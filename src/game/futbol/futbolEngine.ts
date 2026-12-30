import { futbolAudio } from './futbolAudio';
import {
  CAMERA_CONFIGS,
  CameraConfig,
  CameraMode,
  ChallengeMode,
  Club,
  FootballPlayer,
  FORMATIONS,
  MatchDifficulty,
  PITCH_H,
  PITCH_PIXEL_H,
  PITCH_PIXEL_W,
  PITCH_PX_PER_METER,
  PITCH_W,
  StadiumId,
  TACTIC_META,
  TacticStyle,
} from './futbolData';
import { futbolCameraSystem } from './FutbolProScene';
import {
  ActorAnimState,
  AnimActionId,
  AnimContextInfo,
  RefereeGestureId,
  choosePassAnimation,
  chooseShotAnimation,
  createActorAnimState,
  pickGoalCelebrationAction,
  pickSkillMoveAction,
  triggerActorAnimation,
  updateActorAnimation,
} from './futbolAnimation';

import {
  CinematicEventType,
  MatchCinematicState,
  skipMatchCinematic,
  startMatchCinematic,
  stepMatchCinematic,
} from './futbolCinematics';
import { swapRemove } from '../performance/GamePerfUtils';
import { PerformanceManager } from '../performance/PerformanceManager';
import { PerformanceMonitor } from '../performance/PerformanceMonitor';

export {
  CAMERA_CONFIGS,
  PITCH_H,
  PITCH_PIXEL_H,
  PITCH_PIXEL_W,
  PITCH_PX_PER_METER,
  PITCH_W,
  skipMatchCinematic,
};
export type {
  ActorAnimState,
  AnimActionId,
  CameraConfig,
  CameraMode,
  CinematicEventType,
  MatchCinematicState,
  RefereeGestureId,
};

// Official FIFA Law 1 markings for a 105 m × 68 m stadium pitch
export const GOAL_Y_MIN = 30.34; // 68/2 - 7.32/2 (7.32 m goal width)
export const GOAL_Y_MAX = 37.66; // 68/2 + 7.32/2
export const GOAL_HEIGHT = 2.44; // 2.44 m crossbar height
export const PENALTY_BOX_DEPTH = 16.5; // 16.5 m (18 yards)
export const PENALTY_BOX_Y_MIN = 13.84; // 68/2 - 40.32/2 (40.32 m width)
export const PENALTY_BOX_Y_MAX = 54.16; // 68/2 + 40.32/2
export const GOAL_BOX_DEPTH = 5.5; // 5.5 m (6 yards)
export const GOAL_BOX_Y_MIN = 24.84; // 68/2 - 18.32/2 (18.32 m width)
export const GOAL_BOX_Y_MAX = 43.16; // 68/2 + 18.32/2
export const PENALTY_SPOT_DIST = 11.0; // 11.0 m (12 yards)
export const CIRCLE_RADIUS = 9.15; // 9.15 m (10 yards)

export type TeamSide = 'home' | 'away';
export type MatchWeather = 'soleado' | 'atardecer' | 'noche' | 'lluvia';
export type SetPieceKind =
  | 'kickoff'
  | 'throw_in'
  | 'goal_kick'
  | 'corner'
  | 'free_kick_direct'
  | 'free_kick_indirect'
  | 'penalty';

export type PlayOrigin = 'open' | 'throw_in' | 'goal_kick' | 'corner' | 'free_kick_indirect' | 'free_kick_direct' | 'penalty';

export interface MatchInput {
  moveX: number; // -1..1
  moveY: number; // -1..1
  sprint: boolean;
  passPressed: boolean;
  shootHeld: boolean;
  shootReleased: boolean;
  tacklePressed: boolean;
  curveInput?: number; // -1..1 curl adjustment
  cameraLateralInput?: number; // -1..1 optional lateral angle shift behind ball
  diveInput?: -1 | 0 | 1 | null; // explicit GK dive direction during goalkeeper camera
}

export interface PitchActor {
  id: string;
  player: FootballPlayer;
  team: TeamSide;
  slotIndex: number;
  isGk: boolean;
  isCaptain: boolean;
  homeAnchorX: number;
  homeAnchorY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number; // radians
  stamina: number; // 0..100
  animPhase: number;
  kickTimer: number;
  slideTimer: number;
  slideCooldown: number;
  stunTimer: number;
  diveDir: number; // -1 left, 1 right, 0 none
  diveTimer: number;
  hasBall: boolean;
  yellowCards: number;
  redCard: boolean;
  sentOff: boolean;
  injured: boolean;
  injuryDownTimer: number;
  anim: ActorAnimState;
}

export interface BallState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  ownerId: string | null;
  lastTouchTeam: TeamSide | null;
  lastTouchPlayerId: string | null;
  assisterPlayerId: string | null;
  pickupCooldown: number;
  trail: Array<{ x: number; y: number; z: number }>;
  lastPlayOrigin: PlayOrigin;
  touchedSinceRestart: boolean;
  offsideSuspectIds: string[];
  offsideLineX: number;
  gkHoldTimer: number;
}

export interface TurfParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface SkidMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
}

export interface CommentaryItem {
  minute: number;
  text: string;
  type: 'goal' | 'save' | 'card' | 'info';
}

export interface GoalEvent {
  team: TeamSide;
  scorerName: string;
  scorerId: string;
  assisterName?: string;
  minute: number;
  isPenalty?: boolean;
}

export interface MatchStats {
  homeShots: number;
  awayShots: number;
  homeShotsOnTarget: number;
  awayShotsOnTarget: number;
  homePasses: number;
  homePassesCompleted: number;
  awayPasses: number;
  homeTackles: number;
  homePossessionFrames: number;
  awayPossessionFrames: number;
  homeCorners: number;
  awayCorners: number;
  homeSaves: number;
  awaySaves: number;
  homeFouls: number;
  awayFouls: number;
  homeYellowCards: number;
  awayYellowCards: number;
  homeRedCards: number;
  awayRedCards: number;
  homeOffsides: number;
  awayOffsides: number;
  homePenalties: number;
  awayPenalties: number;
  homeFreeKicks: number;
  awayFreeKicks: number;
  homeInjuries: number;
  awayInjuries: number;
}

export interface PlayerLiveMatchStats {
  playerId: string;
  name: string;
  number: number;
  pos: string;
  team: TeamSide;
  started: boolean;
  minutesPlayed: number;
  goals: number;
  assists: number;
  shots: number;
  shotsOnTarget: number;
  passesAttempted: number;
  passesCompleted: number;
  tackles: number;
  interceptions: number;
  saves: number;
  goalsConceded: number;
  foulsCommitted: number;
  yellowCards: number;
  redCards: number;
  rating: number;
}

export interface ImpactRipple {
  x: number;
  y: number;
  z: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface MedicalAttentionAlert {
  id: string;
  playerId: string;
  playerName: string;
  playerNumber: number;
  team: TeamSide;
  clubShortName: string;
  injuryReason: string;
  severity: 'moderada' | 'grave';
  forcedSubRequired: boolean;
  replacementName?: string;
  replacementNumber?: number;
  exhaustedSubs?: boolean;
  timer: number;
}

export interface PendingForcedSub {
  actorId: string;
  starterSlotIndex: number;
  playerName: string;
  playerNumber: number;
  playerPos: string;
  injuryReason: string;
  recommendedBenchIdx: number;
}

export interface SetPieceMeta {
  kind: SetPieceKind;
  x: number;
  y: number;
  team: TeamSide;
  takerId: string;
  wallIds: string[];
  supportIds?: string[];
  lockedPassTargetId?: string | null;
  timer: number;
  maxWait: number;
  promptText: string;
}

export interface AdvantageState {
  team: TeamSide;
  spotX: number;
  spotY: number;
  offenderId: string;
  cardType: 'none' | 'yellow' | 'red';
  timer: number;
}

export interface ReplayActorSnapshot {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  animPhase: number;
  kickTimer: number;
  diveDir: number;
  diveTimer: number;
  slideTimer: number;
  animAction?: AnimActionId;
  animProgress?: number;
  animFoot?: 'right' | 'left';
}

export interface ReplayFrame {
  ballX: number;
  ballY: number;
  ballZ: number;
  ballVx: number;
  ballVy: number;
  ballSpin: number;
  netRippleLeft: number;
  netRippleRight: number;
  actors: ReplayActorSnapshot[];
}

export interface PenaltyShootoutState {
  turnTeam: TeamSide;
  round: number; // 1-indexed
  homeKicks: Array<'goal' | 'miss'>;
  awayKicks: Array<'goal' | 'miss'>;
  homeScore: number;
  awayScore: number;
  kickPhase: 'aim' | 'flight' | 'result';
  phaseTimer: number;
  shooterId: string;
  shooterName: string;
  gkId: string;
  gkName: string;
  suddenDeath: boolean;
  winner: TeamSide | null;
  lastOutcomeText: string;
}

export interface MatchRuntimeState {
  homeClub: Club;
  awayClub: Club;
  difficulty: MatchDifficulty;
  durationRealSec: number;
  elapsedRealSec: number;
  period: 1 | 2 | 3 | 4 | 5; // 1=1H, 2=2H, 3=ET1, 4=ET2, 5=Penalties
  periodElapsedSec: number;
  addedTimeMin: number;
  inAddedTime: boolean;
  knockoutTiebreaker: boolean;
  matchMinute: number; // 0..120
  matchSecond: number; // 0..59
  homeScore: number;
  awayScore: number;
  phase:
    | 'kickoff'
    | 'playing'
    | 'set_piece'
    | 'goal_celebration'
    | 'halftime'
    | 'extratime_break'
    | 'penalty_shootout'
    | 'fulltime';
  phaseTimer: number;
  halftimeTriggered: boolean;
  goalBannerText: string;
  goalSubText: string;
  netRippleLeft: number;
  netRippleRight: number;
  crowdExcitement: number; // 0..1
  cameraShake: number;
  actors: PitchActor[];
  ball: BallState;
  controlledId: string;
  lockToPlayerId: string | null;
  coachAutoMode: boolean;
  shootCharge: number; // 0..1
  passTargetId: string | null;
  homeTactic: TacticStyle;
  awayTactic: TacticStyle;
  cameraX: number;
  cameraY: number;
  cameraMode: CameraMode;
  preferredPlayCamera: 'pro_3d' | 'broadcast';
  prevCameraMode: CameraMode;
  cameraTransition: number; // 0..1 smooth transition progress
  prevCameraX: number;
  prevCameraY: number;
  prevCameraSpotX: number;
  prevCameraSpotY: number;
  prevCameraGoalX: number;
  prevCameraLateral: number;
  prevCameraZoom: number;
  cameraHoldTimer: number;
  cameraSpotX: number;
  cameraSpotY: number;
  cameraGoalX: number;
  cameraLateral: number;
  cameraZoom: number; // 0..1 subtle penalty push-in
  cameraAimX: number; // -1..1 screen left-to-right
  cameraAimY: number; // -0.75..1.0 elevation
  cameraCurve: number; // -1..1 left-to-right ball curl
  cameraLookY?: number;
  prevCameraLookY?: number;
  cameraCinematicBack?: number;
  cameraCinematicHeight?: number;
  prevCameraCinematicBack?: number;
  prevCameraCinematicHeight?: number;
  showTrajectory: boolean;
  gkDiveChoice: -1 | 0 | 1 | null;
  replayBuffer: ReplayFrame[];
  replayActive: boolean;
  replayFrameIdx: number;
  replayTimer: number;
  replaySampleAccum: number;
  replayGoalX: number;
  replaySpotX: number;
  replaySpotY: number;
  particles: TurfParticle[];
  skidMarks: SkidMark[];
  commentaryLog: CommentaryItem[];
  goals: GoalEvent[];
  stats: MatchStats;
  playerStats: Record<string, PlayerLiveMatchStats>;
  mvpPlayerId: string | null;
  impactRipples: ImpactRipple[];
  lastShotSpeedKmh: number;
  setPiece: SetPieceMeta | null;
  advantageState: AdvantageState | null;
  offsideFlash: { x: number; timer: number } | null;
  weather: MatchWeather;
  eventCalloutText: string;
  eventCalloutTimer: number;
  referee: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: number;
    animPhase: number;
    cardTimer: number;
    cardColor: 'yellow' | 'red' | 'double_yellow';
    gesture: RefereeGestureId;
    gestureTimer: number;
  };
  assistantFlagTimer: number;
  assistantFlagSide: 'top' | 'bottom';
  subsUsed: number;
  aiSubsUsed: number;
  maxSubs: number;
  substitutedOutIds: string[];
  careerPlayerGoals: number;
  careerPlayerAssists: number;
  careerPlayerPasses: number;
  careerPlayerShots: number;
  careerPlayerTackles: number;
  shootout: PenaltyShootoutState | null;
  forfeitedBy: TeamSide | null;
  medicalAlert: MedicalAttentionAlert | null;
  pendingForcedSub: PendingForcedSub | null;
  injuryCooldown: number;
  collisionCheckTimer: number;
  isOnlineMatch?: boolean;
  awayControlledId?: string | null;
  remoteAwayInput?: MatchInput | null;
  awayShootCharge?: number;
  stadiumId?: StadiumId;
  manualReplayActive?: boolean;
  challengeMode?: ChallengeMode | null;
  startMinuteOffset?: number;
  freeKickChallenge?: {
    attemptsTotal: number;
    attemptsTaken: number;
    goalsScored: number;
    targetGoals: number;
    resetTimer: number;
    awaitingOutcome: boolean;
  } | null;
  cinematic: MatchCinematicState | null;
  fulltimeCinematicDone: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

export function setCameraMode(
  state: MatchRuntimeState,
  nextMode: CameraMode,
  opts?: {
    spotX?: number;
    spotY?: number;
    goalX?: number;
    lateral?: number;
    immediate?: boolean;
  }
): void {
  futbolCameraSystem.transitionToMode(state, nextMode, opts);
}

export function returnToPlayCamera(state: MatchRuntimeState, immediate = false): void {
  if (state.preferredPlayCamera === 'pro_3d') {
    const ctrl =
      state.actors.find((a) => a.id === state.controlledId && !a.sentOff) ??
      state.actors.find((a) => a.team === 'home' && !a.isGk && !a.sentOff);
    const anchorX = ctrl
      ? Math.min(ctrl.x + 1.6, state.ball.x * 0.45 + ctrl.x * 0.55 + 1.6)
      : state.ball.x;
    const anchorY = ctrl ? ctrl.y * 0.62 + state.ball.y * 0.38 : state.ball.y;
    futbolCameraSystem.transitionToPro3D(
      state,
      clamp(anchorX, 3.5, PITCH_W - 8),
      clamp(anchorY, 7, PITCH_H - 7),
      immediate
    );
  } else {
    futbolCameraSystem.transitionToBroadcast(state, immediate);
  }
}

export function togglePlayCamera(state: MatchRuntimeState): 'pro_3d' | 'broadcast' {
  state.preferredPlayCamera = state.preferredPlayCamera === 'pro_3d' ? 'broadcast' : 'pro_3d';
  if (state.cameraMode === 'broadcast' || state.cameraMode === 'pro_3d') {
    returnToPlayCamera(state, false);
  }
  return state.preferredPlayCamera;
}

export function isInsidePenaltyBox(x: number, y: number, defendingTeam: TeamSide): boolean {
  const inY = y >= PENALTY_BOX_Y_MIN && y <= PENALTY_BOX_Y_MAX;
  if (!inY) return false;
  return defendingTeam === 'home' ? x <= PENALTY_BOX_DEPTH : x >= PITCH_W - PENALTY_BOX_DEPTH;
}

function getActiveActors(state: MatchRuntimeState, team?: TeamSide): PitchActor[] {
  return state.actors.filter((a) => !a.sentOff && (!team || a.team === team));
}

function buildTeamActors(club: Club, team: TeamSide): PitchActor[] {
  const slots = FORMATIONS[club.formation] ?? FORMATIONS['4-3-3'];
  const starters = club.roster.slice(0, 11);
  let captainSlot = 4;
  let bestOvr = -1;
  starters.forEach((p, idx) => {
    if (idx > 0 && p.ovr > bestOvr) {
      bestOvr = p.ovr;
      captainSlot = idx;
    }
  });

  return slots.map((slot, idx) => {
    const player = starters[idx] ?? club.roster[idx % club.roster.length];
    const isHome = team === 'home';
    const anchorX = isHome ? slot.xNorm * PITCH_W : (1 - slot.xNorm) * PITCH_W;
    const anchorY = isHome ? slot.yNorm * PITCH_H : (1 - slot.yNorm) * PITCH_H;

    const kickoffX = isHome
      ? Math.min(PITCH_W * 0.48, anchorX * 0.88 + 4)
      : Math.max(PITCH_W * 0.52, PITCH_W - (1 - anchorX / PITCH_W) * PITCH_W * 0.88 - 4);

    return {
      id: `${team}-${player.id}-${idx}`,
      player,
      team,
      slotIndex: idx,
      isGk: idx === 0,
      isCaptain: idx === captainSlot,
      homeAnchorX: anchorX,
      homeAnchorY: anchorY,
      x: kickoffX,
      y: anchorY,
      vx: 0,
      vy: 0,
      facing: isHome ? 0 : Math.PI,
      stamina: Math.max(65, player.stamina),
      animPhase: idx * 0.7,
      kickTimer: 0,
      slideTimer: 0,
      slideCooldown: 0,
      stunTimer: 0,
      diveDir: 0,
      diveTimer: 0,
      hasBall: false,
      yellowCards: 0,
      redCard: false,
      sentOff: false,
      injured: false,
      injuryDownTimer: 0,
      anim: createActorAnimState(idx),
    };
  });
}

function pushCommentary(
  state: MatchRuntimeState,
  text: string,
  type: CommentaryItem['type'] = 'info'
): void {
  state.commentaryLog.unshift({
    minute: Math.max(1, state.matchMinute),
    text,
    type,
  });
  if (state.commentaryLog.length > 16) {
    state.commentaryLog.length = 16;
  }
}

function addStoppageTime(state: MatchRuntimeState, mins: number): void {
  const cap = state.period <= 2 ? 5 : 2;
  state.addedTimeMin = clamp(Math.round((state.addedTimeMin + mins) * 10) / 10, 1, cap);
}

function ensureLivePlayerStat(
  state: MatchRuntimeState,
  player: FootballPlayer,
  team: TeamSide,
  started: boolean
): PlayerLiveMatchStats {
  const existing = state.playerStats[player.id];
  if (existing) return existing;
  const created: PlayerLiveMatchStats = {
    playerId: player.id,
    name: player.name,
    number: player.number,
    pos: player.pos,
    team,
    started,
    minutesPlayed: 0,
    goals: 0,
    assists: 0,
    shots: 0,
    shotsOnTarget: 0,
    passesAttempted: 0,
    passesCompleted: 0,
    tackles: 0,
    interceptions: 0,
    saves: 0,
    goalsConceded: 0,
    foulsCommitted: 0,
    yellowCards: 0,
    redCards: 0,
    rating: 6.4,
  };
  state.playerStats[player.id] = created;
  return created;
}

export function refreshLivePlayerRatings(state: MatchRuntimeState): void {
  let bestId: string | null = null;
  let bestRating = -1;
  for (const s of Object.values(state.playerStats)) {
    const teamGoals = s.team === 'home' ? state.homeScore : state.awayScore;
    const oppGoals = s.team === 'home' ? state.awayScore : state.homeScore;
    const resultDelta = teamGoals > oppGoals ? 0.45 : teamGoals === oppGoals ? 0.1 : -0.2;
    const passPct =
      s.passesAttempted >= 3 ? s.passesCompleted / s.passesAttempted : 0.72;
    const passDelta = (passPct - 0.7) * 0.65 + Math.min(0.45, s.passesCompleted * 0.025);
    let score = 6.35 + resultDelta + passDelta;

    score += s.goals * 1.15;
    score += s.assists * 0.75;
    score += Math.min(0.6, s.shotsOnTarget * 0.22);
    score += Math.min(0.75, s.tackles * 0.22 + s.interceptions * 0.18);

    if (s.pos === 'POR') {
      score += Math.min(1.4, s.saves * 0.36);
      if (oppGoals === 0 && s.minutesPlayed >= 20) score += 0.55;
      score -= s.goalsConceded * 0.32;
    } else if (s.pos === 'DEF') {
      if (oppGoals === 0 && s.minutesPlayed >= 20) score += 0.35;
      score -= Math.min(0.45, oppGoals * 0.14);
    }

    score -= s.foulsCommitted * 0.12;
    score -= s.yellowCards * 0.35;
    score -= s.redCards * 1.4;

    s.rating = Number(clamp(score, 4.8, 10.0).toFixed(1));
    if (s.minutesPlayed > 0.5 || s.started) {
      if (s.rating > bestRating) {
        bestRating = s.rating;
        bestId = s.playerId;
      }
    }
  }
  state.mvpPlayerId = bestId;
}

export function createMatchState(params: {
  homeClub: Club;
  awayClub: Club;
  difficulty: MatchDifficulty;
  durationRealSec: number;
  weather?: MatchWeather;
  stadiumId?: StadiumId;
  lockToPlayerId?: string | null;
  coachAutoMode?: boolean;
  knockoutTiebreaker?: boolean;
  initialHomeScore?: number;
  initialAwayScore?: number;
  startMinute?: number;
  challengeMode?: ChallengeMode | null;
  challengeTargetGoals?: number;
}): MatchRuntimeState {
  const cloneClub = (club: Club): Club => ({
    ...club,
    roster: club.roster.map((p) => ({
      ...p,
      stats: { ...p.stats },
      seasonStats: p.seasonStats ? { ...p.seasonStats } : undefined,
    })),
  });
  const homeClub = cloneClub(params.homeClub);
  const awayClub = cloneClub(params.awayClub);

  const homeActors = buildTeamActors(homeClub, 'home');
  const awayActors = buildTeamActors(awayClub, 'away');
  const actors = [...homeActors, ...awayActors];

  let controlled = homeActors[9] ?? homeActors[homeActors.length - 1];
  if (params.lockToPlayerId) {
    const found = homeActors.find((a) => a.player.id === params.lockToPlayerId);
    if (found) controlled = found;
  }

  controlled.x = PITCH_W * 0.485;
  controlled.y = PITCH_H * 0.5;

  const state: MatchRuntimeState = {
    homeClub,
    awayClub,
    difficulty: params.difficulty,
    durationRealSec: params.durationRealSec,
    elapsedRealSec: 0,
    period: 1,
    periodElapsedSec: 0,
    addedTimeMin: 1,
    inAddedTime: false,
    knockoutTiebreaker: Boolean(params.knockoutTiebreaker),
    matchMinute: 0,
    matchSecond: 0,
    homeScore: 0,
    awayScore: 0,
    phase: 'kickoff',
    phaseTimer: 0.75,
    halftimeTriggered: false,
    goalBannerText: '',
    goalSubText: '',
    netRippleLeft: 0,
    netRippleRight: 0,
    crowdExcitement: 0.35,
    cameraShake: 0,
    actors,
    ball: {
      x: PITCH_W * 0.5,
      y: PITCH_H * 0.5,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      ownerId: null,
      lastTouchTeam: null,
      lastTouchPlayerId: null,
      assisterPlayerId: null,
      pickupCooldown: 0,
      trail: [],
      lastPlayOrigin: 'open',
      touchedSinceRestart: true,
      offsideSuspectIds: [],
      offsideLineX: PITCH_W * 0.5,
      gkHoldTimer: 0,
    },
    controlledId: controlled.id,
    lockToPlayerId: params.lockToPlayerId ?? null,
    coachAutoMode: params.coachAutoMode ?? false,
    shootCharge: 0,
    passTargetId: null,
    homeTactic: params.homeClub.tactic,
    awayTactic: params.awayClub.tactic,
    cameraX: PITCH_W * 0.5,
    cameraY: PITCH_H * 0.5,
    cameraMode: 'pro_3d',
    preferredPlayCamera: 'pro_3d',
    prevCameraMode: 'pro_3d',
    cameraTransition: 1,
    prevCameraX: PITCH_W * 0.5,
    prevCameraY: PITCH_H * 0.5,
    prevCameraSpotX: clamp(controlled.x + 1.6, 3.5, PITCH_W - 8),
    prevCameraSpotY: clamp(controlled.y, 7, PITCH_H - 7),
    prevCameraGoalX: PITCH_W,
    prevCameraLateral: 0,
    prevCameraZoom: 0,
    cameraHoldTimer: 0,
    cameraSpotX: clamp(controlled.x + 1.6, 3.5, PITCH_W - 8),
    cameraSpotY: clamp(controlled.y, 7, PITCH_H - 7),
    cameraGoalX: PITCH_W,
    cameraLateral: 0,
    cameraZoom: 0,
    cameraAimX: 0,
    cameraAimY: 0.22,
    cameraCurve: 0,
    showTrajectory: true,
    gkDiveChoice: null,
    replayBuffer: [],
    replayActive: false,
    replayFrameIdx: 0,
    replayTimer: 0,
    replaySampleAccum: 0,
    replayGoalX: PITCH_W,
    replaySpotX: PITCH_W * 0.85,
    replaySpotY: PITCH_H * 0.5,
    particles: [],
    skidMarks: [],
    commentaryLog: [
      {
        minute: 1,
        text: `¡Pitido inicial! ${params.homeClub.name} vs ${params.awayClub.name} bajo reglamento oficial FIFA.`,
        type: 'info',
      },
    ],
    goals: [],
    stats: {
      homeShots: 0,
      awayShots: 0,
      homeShotsOnTarget: 0,
      awayShotsOnTarget: 0,
      homePasses: 0,
      homePassesCompleted: 0,
      awayPasses: 0,
      homeTackles: 0,
      homePossessionFrames: 0,
      awayPossessionFrames: 0,
      homeCorners: 0,
      awayCorners: 0,
      homeSaves: 0,
      awaySaves: 0,
      homeFouls: 0,
      awayFouls: 0,
      homeYellowCards: 0,
      awayYellowCards: 0,
      homeRedCards: 0,
      awayRedCards: 0,
      homeOffsides: 0,
      awayOffsides: 0,
      homePenalties: 0,
      awayPenalties: 0,
      homeFreeKicks: 0,
      awayFreeKicks: 0,
      homeInjuries: 0,
      awayInjuries: 0,
    },
    playerStats: {},
    mvpPlayerId: null,
    impactRipples: [],
    lastShotSpeedKmh: 0,
    setPiece: null,
    advantageState: null,
    offsideFlash: null,
    weather: params.weather ?? 'soleado',
    eventCalloutText: '¡PITIDO INICIAL!',
    eventCalloutTimer: 1.4,
    referee: {
      x: PITCH_W * 0.5,
      y: PITCH_H * 0.34,
      vx: 0,
      vy: 0,
      facing: Math.PI / 2,
      animPhase: 0,
      cardTimer: 0,
      cardColor: 'yellow',
      gesture: 'whistle',
      gestureTimer: 1.2,
    },
    assistantFlagTimer: 0,
    assistantFlagSide: 'top',
    subsUsed: 0,
    aiSubsUsed: 0,
    maxSubs: 5,
    substitutedOutIds: [],
    careerPlayerGoals: 0,
    careerPlayerAssists: 0,
    careerPlayerPasses: 0,
    careerPlayerShots: 0,
    careerPlayerTackles: 0,
    shootout: null,
    forfeitedBy: null,
    medicalAlert: null,
    pendingForcedSub: null,
    injuryCooldown: 42.0,
    collisionCheckTimer: 0,
    isOnlineMatch: false,
    awayControlledId: awayActors[9]?.id ?? awayActors[awayActors.length - 1]?.id ?? null,
    remoteAwayInput: null,
    awayShootCharge: 0,
    stadiumId: params.stadiumId ?? 'estadio_pro',
    manualReplayActive: false,
    challengeMode: params.challengeMode ?? null,
    startMinuteOffset: params.startMinute && params.startMinute > 0 ? params.startMinute : 0,
    freeKickChallenge:
      params.challengeMode === 'free_kick'
        ? {
            attemptsTotal: 5,
            attemptsTaken: 0,
            goalsScored: 0,
            targetGoals: params.challengeTargetGoals ?? 2,
            resetTimer: 0,
            awaitingOutcome: false,
          }
        : null,
    cinematic: null,
    fulltimeCinematicDone: false,
  };

  if (typeof params.initialHomeScore === 'number') state.homeScore = params.initialHomeScore;
  if (typeof params.initialAwayScore === 'number') state.awayScore = params.initialAwayScore;
  if (params.startMinute && params.startMinute >= 45) {
    state.period = 2;
    state.halftimeTriggered = true;
    state.matchMinute = params.startMinute;
  }

  actors.forEach((a) => ensureLivePlayerStat(state, a.player, a.team, true));
  refreshLivePlayerRatings(state);
  resetPositionsForKickoff(state, 'home');

  if (params.challengeMode === 'penalty_shootout') {
    initPenaltyShootout(state);
  } else if (params.challengeMode === 'free_kick') {
    setupFreeKickChallengeSpot(state, 0);
  }

  return state;
}

const FREE_KICK_CHALLENGE_SPOTS: Array<{ x: number; y: number; label: string }> = [
  { x: PITCH_W - 21.5, y: PITCH_H * 0.5, label: 'TIRO LIBRE 1/5 • FRONTAL' },
  { x: PITCH_W - 22.5, y: PITCH_H * 0.36, label: 'TIRO LIBRE 2/5 • PERFIL IZQUIERDO' },
  { x: PITCH_W - 22.5, y: PITCH_H * 0.64, label: 'TIRO LIBRE 3/5 • PERFIL DERECHO' },
  { x: PITCH_W - 26.5, y: PITCH_H * 0.44, label: 'TIRO LIBRE 4/5 • LARGA DISTANCIA' },
  { x: PITCH_W - 19.5, y: PITCH_H * 0.56, label: 'TIRO LIBRE 5/5 • DECISIVO' },
];

function setupFreeKickChallengeSpot(state: MatchRuntimeState, attemptIdx: number): void {
  const spot = FREE_KICK_CHALLENGE_SPOTS[attemptIdx % FREE_KICK_CHALLENGE_SPOTS.length];
  setupSetPiece(state, 'free_kick_direct', spot.x, spot.y, 'home', spot.label);
  if (state.setPiece) {
    state.setPiece.maxWait = 18;
  }
  if (state.freeKickChallenge) {
    state.freeKickChallenge.awaitingOutcome = true;
    state.freeKickChallenge.resetTimer = 0;
  }
}

export function triggerInstantReplay(state: MatchRuntimeState): boolean {
  if (state.manualReplayActive) {
    state.manualReplayActive = false;
    state.replayActive = false;
    returnToPlayCamera(state);
    return false;
  }
  if (state.phase !== 'playing' || state.replayBuffer.length < 10) {
    return false;
  }
  state.manualReplayActive = true;
  state.replayActive = true;
  state.replayFrameIdx = 0;
  state.replayGoalX = state.ball.x >= PITCH_W * 0.5 ? PITCH_W : 0;
  futbolCameraSystem.transitionToReplay(state, state.replayGoalX);
  state.eventCalloutText = 'REPETICIÓN INSTANTÁNEA';
  state.eventCalloutTimer = 1.6;
  return true;
}

export function resumeFromHalftime(
  state: MatchRuntimeState,
  talkOption: 'ataque' | 'control' | 'orden'
): void {
  getActiveActors(state).forEach((a) => {
    const boost = a.team === 'home' ? 18 : 10;
    a.stamina = Math.min(100, a.stamina + boost);
  });
  if (talkOption === 'ataque') {
    state.homeTactic = 'ofensivo';
    pushCommentary(state, 'Charla ofensiva en el vestuario: ¡a buscar la portería rival!', 'info');
  } else if (talkOption === 'control') {
    state.homeTactic = 'equilibrado';
    pushCommentary(state, 'Consigna de calma y toque para dominar la segunda mitad.', 'info');
  } else {
    state.homeTactic = 'contraataque';
    pushCommentary(state, 'Líneas juntas y velocidad al contraataque en el segundo tiempo.', 'info');
  }
  state.period = 2;
  state.periodElapsedSec = 0;
  state.addedTimeMin = 1;
  state.inAddedTime = false;
  state.matchMinute = 45;
  state.matchSecond = 0;
  resetPositionsForKickoff(state, 'away');
  state.phase = 'kickoff';
  state.phaseTimer = 0.65;
  state.eventCalloutText = '¡2ª PARTE EN JUEGO!';
  state.eventCalloutTimer = 1.6;
  futbolAudio.playWhistle('kickoff');
}

export function startExtraTime(state: MatchRuntimeState): void {
  getActiveActors(state).forEach((a) => {
    a.stamina = Math.min(100, a.stamina + 22);
  });
  state.maxSubs = 6; // IFAB Law 3: +1 substitution permitted in Extra Time
  state.period = 3;
  state.periodElapsedSec = 0;
  state.addedTimeMin = 1;
  state.inAddedTime = false;
  state.matchMinute = 90;
  state.matchSecond = 0;
  resetPositionsForKickoff(state, 'home');
  state.phase = 'kickoff';
  state.phaseTimer = 0.75;
  state.eventCalloutText = '¡PRÓRROGA • 1ª PARTE!';
  state.eventCalloutTimer = 1.8;
  pushCommentary(state, 'Arranca la prórroga (2x15 min). Se habilita 1 cambio extra por equipo.', 'info');
  futbolAudio.playWhistle('kickoff');
}

export function substituteHomePlayer(
  state: MatchRuntimeState,
  starterIdx: number,
  benchIdx: number
): boolean {
  if (state.subsUsed >= state.maxSubs) return false;
  const fullRosterIdx = 11 + benchIdx;
  const outPlayer = state.homeClub.roster[starterIdx];
  const inPlayer = state.homeClub.roster[fullRosterIdx];
  if (!outPlayer || !inPlayer || starterIdx === 0) return false;
  if (state.substitutedOutIds.includes(inPlayer.id)) return false;

  const actorIdx = state.actors.findIndex(
    (a) => a.team === 'home' && a.slotIndex === starterIdx
  );
  if (actorIdx < 0 || state.actors[actorIdx].sentOff) return false; // Sent-off player cannot be substituted

  state.substitutedOutIds.push(outPlayer.id);

  const nextRoster = [...state.homeClub.roster];
  nextRoster[starterIdx] = inPlayer;
  nextRoster[fullRosterIdx] = outPlayer;
  state.homeClub = { ...state.homeClub, roster: nextRoster };

  const oldActor = state.actors[actorIdx];
  const newId = `home-${inPlayer.id}-${starterIdx}`;
  const wasControlled = state.controlledId === oldActor.id;
  state.actors[actorIdx] = {
    ...oldActor,
    id: newId,
    player: inPlayer,
    stamina: 100,
    yellowCards: 0,
    redCard: false,
    sentOff: false,
    injured: false,
    injuryDownTimer: 0,
    anim: createActorAnimState(starterIdx),
  };
  if (wasControlled) {
    state.controlledId = newId;
  }
  ensureLivePlayerStat(state, inPlayer, 'home', false);

  state.subsUsed += 1;
  addStoppageTime(state, 0.5);
  state.eventCalloutText = `CAMBIO: Entra ${inPlayer.name.split(' ')[0]} #${inPlayer.number}`;
  state.eventCalloutTimer = 2.0;
  pushCommentary(
    state,
    `Cambio en ${state.homeClub.shortName}: entra ${inPlayer.name} por ${outPlayer.name}.`,
    'info'
  );
  if (!state.freeKickChallenge && state.phase !== 'penalty_shootout' && state.phase !== 'fulltime') {
    startMatchCinematic(state, {
      type: 'substitution',
      team: 'home',
      subOutPlayer: outPlayer,
      subInPlayer: inPlayer,
      subClub: state.homeClub,
      restoreSetPieceCamera: state.phase === 'set_piece',
    });
  }
  return true;
}

export function confirmForcedHomeSub(
  state: MatchRuntimeState,
  benchIdx: number
): boolean {
  const pending = state.pendingForcedSub;
  if (!pending) return false;
  const ok = substituteHomePlayer(state, pending.starterSlotIndex, benchIdx);
  if (!ok) return false;

  const replacement = state.homeClub.roster[pending.starterSlotIndex];
  state.pendingForcedSub = null;
  state.medicalAlert = {
    id: `med-done-${Date.now()}`,
    playerId: pending.actorId,
    playerName: pending.playerName,
    playerNumber: pending.playerNumber,
    team: 'home',
    clubShortName: state.homeClub.shortName,
    injuryReason: pending.injuryReason,
    severity: 'grave',
    forcedSubRequired: false,
    replacementName: replacement?.name,
    replacementNumber: replacement?.number,
    timer: 4.2,
  };
  futbolAudio.playWhistle('kickoff');
  return true;
}

function tryAiSubstitution(state: MatchRuntimeState): void {
  if (state.aiSubsUsed >= state.maxSubs || state.matchMinute < 58) return;
  const benchStart = 11 + state.aiSubsUsed;
  const inPlayer = state.awayClub.roster[benchStart];
  if (!inPlayer || inPlayer.pos === 'POR') return;

  const tiredStarter = state.actors
    .filter((a) => a.team === 'away' && !a.isGk && !a.sentOff && a.stamina < 62)
    .sort((a, b) => a.stamina - b.stamina)[0];
  if (!tiredStarter) return;

  const starterIdx = tiredStarter.slotIndex;
  const outPlayer = state.awayClub.roster[starterIdx];
  if (!outPlayer) return;

  const nextRoster = [...state.awayClub.roster];
  nextRoster[starterIdx] = inPlayer;
  nextRoster[benchStart] = outPlayer;
  state.awayClub = { ...state.awayClub, roster: nextRoster };

  const actorIdx = state.actors.findIndex((a) => a.id === tiredStarter.id);
  if (actorIdx >= 0) {
    state.actors[actorIdx] = {
      ...tiredStarter,
      id: `away-${inPlayer.id}-${starterIdx}`,
      player: inPlayer,
      stamina: 100,
      yellowCards: 0,
      redCard: false,
      sentOff: false,
      injured: false,
      injuryDownTimer: 0,
      anim: createActorAnimState(starterIdx),
    };
    ensureLivePlayerStat(state, inPlayer, 'away', false);
  }

  state.aiSubsUsed += 1;
  addStoppageTime(state, 0.5);
  pushCommentary(
    state,
    `Cambio en ${state.awayClub.shortName}: ingresa ${inPlayer.name} por ${outPlayer.name}.`,
    'info'
  );
  if (
    !state.freeKickChallenge &&
    !state.cinematic &&
    state.phase === 'playing'
  ) {
    startMatchCinematic(state, {
      type: 'substitution',
      team: 'away',
      subOutPlayer: outPlayer,
      subInPlayer: inPlayer,
      subClub: state.awayClub,
    });
  }
}

function findEligibleBenchIndex(
  state: MatchRuntimeState,
  club: Club,
  preferredPos: string
): number {
  const bench = club.roster.slice(11);
  let bestIdx = -1;
  let bestScore = -999;

  bench.forEach((p, idx) => {
    if (state.substitutedOutIds.includes(p.id)) return;
    if (p.pos === 'POR') return; // Field injuries replaced by outfield bench players
    const posMatch = p.pos === preferredPos ? 25 : 0;
    const score = posMatch + p.ovr;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });
  return bestIdx;
}

function triggerPlayerInjury(
  state: MatchRuntimeState,
  victim: PitchActor,
  impactSpeed: number,
  isSlideCollision: boolean
): void {
  if (
    victim.sentOff ||
    victim.injured ||
    victim.isGk ||
    state.injuryCooldown > 0 ||
    state.stats.homeInjuries + state.stats.awayInjuries >= 1
  ) {
    return;
  }

  const slideReasons = [
    'Torcedura de tobillo tras entrada fuerte',
    'Contusión tibial por barrida',
    'Impacto fuerte en rodilla',
  ];
  const collisionReasons = [
    'Choque violento a alta velocidad',
    'Contusión costal tras colisión',
    'Sobrecarga muscular tras impacto',
  ];
  const pool = isSlideCollision ? slideReasons : collisionReasons;
  const injuryReason = pool[Math.floor(Math.random() * pool.length)];
  const severity: 'moderada' | 'grave' =
    impactSpeed > 16.5 && Math.random() < 0.35 ? 'grave' : 'moderada';

  victim.injured = true;
  victim.injuryDownTimer = 2.6;
  victim.hasBall = false;
  victim.vx = 0;
  victim.vy = 0;
  if (state.ball.ownerId === victim.id) {
    state.ball.ownerId = null;
  }

  state.injuryCooldown = 95.0;
  addStoppageTime(state, 0.8);
  state.cameraShake = Math.max(state.cameraShake, 0.48);
  spawnParticles(state, victim.x, victim.y, 10, '#f87171', 4.5);
  futbolAudio.playWhistle('foul');

  if (victim.team === 'home') state.stats.homeInjuries += 1;
  else state.stats.awayInjuries += 1;

  const club = victim.team === 'home' ? state.homeClub : state.awayClub;

  if (victim.team === 'away') {
    const benchIdx = findEligibleBenchIndex(state, state.awayClub, victim.player.pos);
    if (state.aiSubsUsed < state.maxSubs && benchIdx >= 0) {
      const fullIdx = 11 + benchIdx;
      const inPlayer = state.awayClub.roster[fullIdx];
      const outPlayer = state.awayClub.roster[victim.slotIndex];
      state.substitutedOutIds.push(outPlayer.id);

      const nextRoster = [...state.awayClub.roster];
      nextRoster[victim.slotIndex] = inPlayer;
      nextRoster[fullIdx] = outPlayer;
      state.awayClub = { ...state.awayClub, roster: nextRoster };

      const actorIdx = state.actors.findIndex((a) => a.id === victim.id);
      if (actorIdx >= 0) {
        state.actors[actorIdx] = {
          ...victim,
          id: `away-${inPlayer.id}-${victim.slotIndex}`,
          player: inPlayer,
          stamina: 100,
          yellowCards: 0,
          redCard: false,
          sentOff: false,
          injured: false,
          injuryDownTimer: 0,
          anim: createActorAnimState(victim.slotIndex),
        };
      }
      state.aiSubsUsed += 1;
      addStoppageTime(state, 0.5);

      state.medicalAlert = {
        id: `med-${Date.now()}`,
        playerId: victim.id,
        playerName: victim.player.name,
        playerNumber: victim.player.number,
        team: 'away',
        clubShortName: club.shortName,
        injuryReason,
        severity,
        forcedSubRequired: true,
        replacementName: inPlayer.name,
        replacementNumber: inPlayer.number,
        timer: 5.5,
      };
      state.eventCalloutText = `ATENCIÓN MÉDICA · CAMBIO FORZADO (${club.shortName})`;
      state.eventCalloutTimer = 2.4;
      pushCommentary(
        state,
        `🚑 Atención médica: ${victim.player.name} se retira lesionado (${injuryReason}). Entra ${inPlayer.name}.`,
        'card'
      );
    } else {
      victim.sentOff = true;
      state.medicalAlert = {
        id: `med-${Date.now()}`,
        playerId: victim.id,
        playerName: victim.player.name,
        playerNumber: victim.player.number,
        team: 'away',
        clubShortName: club.shortName,
        injuryReason,
        severity,
        forcedSubRequired: false,
        exhaustedSubs: true,
        timer: 5.5,
      };
      state.eventCalloutText = `ATENCIÓN MÉDICA · SIN CAMBIOS (${club.shortName})`;
      state.eventCalloutTimer = 2.4;
      pushCommentary(
        state,
        `🚑 Lesión de ${victim.player.name} (${injuryReason}). ${club.shortName} agota cambios y queda con uno menos.`,
        'card'
      );
      if (getActiveActors(state, 'away').length < 7) {
        state.forfeitedBy = 'away';
        state.homeScore = Math.max(state.homeScore, state.awayScore + 3);
        refreshLivePlayerRatings(state);
        enterFulltimePhase(state);
        return;
      }
    }
    if (!state.freeKickChallenge) {
      startMatchCinematic(state, {
        type: 'injury',
        team: 'away',
        primaryActor: victim,
        spotX: victim.x,
        spotY: victim.y,
        injuryReason,
        injurySeverity: severity,
      });
    }
    return;
  }

  // Home team injury
  const benchIdx = findEligibleBenchIndex(state, state.homeClub, victim.player.pos);
  if (state.subsUsed < state.maxSubs && benchIdx >= 0) {
    if (state.coachAutoMode || state.lockToPlayerId) {
      const inPlayer = state.homeClub.roster[11 + benchIdx];
      const wasLocked = state.lockToPlayerId === victim.player.id;
      substituteHomePlayer(state, victim.slotIndex, benchIdx);
      if (wasLocked && inPlayer) {
        state.lockToPlayerId = inPlayer.id;
        state.controlledId = `home-${inPlayer.id}-${victim.slotIndex}`;
      }
      state.medicalAlert = {
        id: `med-${Date.now()}`,
        playerId: victim.id,
        playerName: victim.player.name,
        playerNumber: victim.player.number,
        team: 'home',
        clubShortName: club.shortName,
        injuryReason,
        severity,
        forcedSubRequired: true,
        replacementName: inPlayer?.name,
        replacementNumber: inPlayer?.number,
        timer: 5.5,
      };
      state.eventCalloutText = `ATENCIÓN MÉDICA · CAMBIO FORZADO`;
      state.eventCalloutTimer = 2.4;
      pushCommentary(
        state,
        `🚑 Atención médica: ${victim.player.name} lesionado (${injuryReason}). Cambio forzado por ${inPlayer?.name}.`,
        'card'
      );
    } else {
      // Force human player/manager to perform mandatory medical substitution
      state.pendingForcedSub = {
        actorId: victim.id,
        starterSlotIndex: victim.slotIndex,
        playerName: victim.player.name,
        playerNumber: victim.player.number,
        playerPos: victim.player.pos,
        injuryReason,
        recommendedBenchIdx: benchIdx,
      };
      state.medicalAlert = {
        id: `med-${Date.now()}`,
        playerId: victim.id,
        playerName: victim.player.name,
        playerNumber: victim.player.number,
        team: 'home',
        clubShortName: club.shortName,
        injuryReason,
        severity,
        forcedSubRequired: true,
        timer: 6.5,
      };
      state.eventCalloutText = `🚑 ATENCIÓN MÉDICA: ${victim.player.name.split(' ')[0].toUpperCase()}`;
      state.eventCalloutTimer = 2.6;
      pushCommentary(
        state,
        `🚑 ¡Atención médica requerida! ${victim.player.name} no puede continuar (${injuryReason}). Cambio obligatorio.`,
        'card'
      );
    }
  } else {
    victim.sentOff = true;
    if (victim.id === state.controlledId) {
      const nextCtrl = getActiveActors(state, 'home').find((a) => !a.isGk);
      if (nextCtrl) state.controlledId = nextCtrl.id;
    }
    state.medicalAlert = {
      id: `med-${Date.now()}`,
      playerId: victim.id,
      playerName: victim.player.name,
      playerNumber: victim.player.number,
      team: 'home',
      clubShortName: club.shortName,
      injuryReason,
      severity,
      forcedSubRequired: false,
      exhaustedSubs: true,
      timer: 5.5,
    };
    state.eventCalloutText = `ATENCIÓN MÉDICA · CAMBIOS AGOTADOS`;
    state.eventCalloutTimer = 2.4;
    pushCommentary(
      state,
      `🚑 ${victim.player.name} se retira lesionado (${injuryReason}) sin cambios disponibles.`,
      'card'
    );
    if (getActiveActors(state, 'home').length < 7) {
      state.forfeitedBy = 'home';
      state.awayScore = Math.max(state.awayScore, state.homeScore + 3);
      refreshLivePlayerRatings(state);
      enterFulltimePhase(state);
      return;
    }
  }
  if (!state.freeKickChallenge) {
    startMatchCinematic(state, {
      type: 'injury',
      team: 'home',
      primaryActor: victim,
      spotX: victim.x,
      spotY: victim.y,
      injuryReason,
      injurySeverity: severity,
    });
  }
}

function enterFulltimePhase(state: MatchRuntimeState): void {
  state.phase = 'fulltime';
  futbolAudio.playWhistle('fulltime');
  if (state.freeKickChallenge) {
    state.fulltimeCinematicDone = true;
    state.cinematic = null;
    return;
  }
  state.fulltimeCinematicDone = false;
  startMatchCinematic(state, { type: 'fulltime' });
}

function resetPositionsForKickoff(state: MatchRuntimeState, kickoffTeam: TeamSide): void {
  getActiveActors(state).forEach((a) => {
    const isHome = a.team === 'home';
    a.x = isHome
      ? Math.min(PITCH_W * 0.44, a.homeAnchorX * 0.85 + 4)
      : Math.max(PITCH_W * 0.56, PITCH_W - (PITCH_W - a.homeAnchorX) * 0.85 - 4);
    a.y = a.homeAnchorY;
    // IFAB Law 8: defending players must be outside the center circle
    if (a.team !== kickoffTeam) {
      const dc = dist(a.x, a.y, PITCH_W * 0.5, PITCH_H * 0.5);
      if (dc < CIRCLE_RADIUS + 0.5) {
        a.x = isHome
          ? PITCH_W * 0.5 - (CIRCLE_RADIUS + 0.7)
          : PITCH_W * 0.5 + (CIRCLE_RADIUS + 0.7);
      }
    }
    a.vx = 0;
    a.vy = 0;
    a.facing = isHome ? 0 : Math.PI;
    a.hasBall = false;
    a.slideTimer = 0;
    a.stunTimer = 0;
    a.diveTimer = 0;
    a.injured = false;
    a.injuryDownTimer = 0;
  });

  const activeKickoff = getActiveActors(state, kickoffTeam);
  const taker =
    activeKickoff.find((a) => !a.isGk && a.slotIndex >= 8) ??
    activeKickoff.find((a) => !a.isGk) ??
    activeKickoff[0];

  if (taker) {
    taker.x = kickoffTeam === 'home' ? PITCH_W * 0.488 : PITCH_W * 0.512;
    taker.y = PITCH_H * 0.5;
    if (kickoffTeam === 'home' && !state.lockToPlayerId && !taker.isGk) {
      state.controlledId = taker.id;
    }
  }

  state.ball.x = PITCH_W * 0.5;
  state.ball.y = PITCH_H * 0.5;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.ownerId = null;
  state.ball.pickupCooldown = 0.15;
  state.ball.trail = [];
  state.ball.lastPlayOrigin = 'open';
  state.ball.touchedSinceRestart = true;
  state.ball.offsideSuspectIds = [];
  state.ball.gkHoldTimer = 0;
  state.advantageState = null;
  returnToPlayCamera(state);
  state.cameraHoldTimer = 0;
  state.cameraCurve = 0;
  state.gkDiveChoice = null;
  state.replayActive = false;
  state.replayBuffer = [];
}

function setupSetPiece(
  state: MatchRuntimeState,
  kind: SetPieceKind,
  x: number,
  y: number,
  team: TeamSide,
  callout: string
): void {
  const b = state.ball;
  const cx = clamp(x, 0.8, PITCH_W - 0.8);
  const cy = clamp(y, 0.8, PITCH_H - 0.8);

  b.x = cx;
  b.y = cy;
  b.z = 0;
  b.vx = 0;
  b.vy = 0;
  b.vz = 0;
  b.spin = 0;
  b.ownerId = null;
  b.trail = [];
  b.offsideSuspectIds = [];
  b.gkHoldTimer = 0;
  b.touchedSinceRestart = false;
  b.lastPlayOrigin =
    kind === 'throw_in'
      ? 'throw_in'
      : kind === 'goal_kick'
      ? 'goal_kick'
      : kind === 'corner'
      ? 'corner'
      : kind === 'free_kick_indirect'
      ? 'free_kick_indirect'
      : kind === 'penalty'
      ? 'penalty'
      : 'free_kick_direct';

  state.actors.forEach((a) => {
    a.hasBall = false;
    a.vx = 0;
    a.vy = 0;
    a.slideTimer = 0;
    a.diveTimer = 0;
  });

  const activeTeam = getActiveActors(state, team);
  const activeOpp = getActiveActors(state, team === 'home' ? 'away' : 'home');

  let taker: PitchActor;
  if (kind === 'goal_kick') {
    taker = activeTeam.find((a) => a.isGk) ?? activeTeam[0];
  } else if (kind === 'penalty') {
    // Best shooter takes the penalty
    taker =
      [...activeTeam]
        .filter((a) => !a.isGk)
        .sort((a, c) => c.player.stats.sho - a.player.stats.sho)[0] ?? activeTeam[0];
  } else {
    taker =
      [...activeTeam]
        .filter((a) => !a.isGk)
        .sort((a, c) => dist(a.x, a.y, cx, cy) - dist(c.x, c.y, cx, cy))[0] ?? activeTeam[0];
  }

  // Place taker behind ball facing goal / play
  const atkGoalX = team === 'home' ? PITCH_W : 0;
  const aimAng = Math.atan2(PITCH_H * 0.5 - cy, atkGoalX - cx);
  if (kind === 'penalty') {
    taker.x = cx + (team === 'home' ? -2.35 : 2.35);
    taker.y = cy;
    taker.facing = team === 'home' ? 0 : Math.PI;
  } else if (kind === 'throw_in') {
    taker.x = cx;
    taker.y = cy < PITCH_H * 0.5 ? 0.45 : PITCH_H - 0.45;
    taker.facing = cy < PITCH_H * 0.5 ? Math.PI / 2 : -Math.PI / 2;
  } else {
    taker.x = clamp(cx - Math.cos(aimAng) * 1.35, 1, PITCH_W - 1);
    taker.y = clamp(cy - Math.sin(aimAng) * 1.35, 1, PITCH_H - 1);
    taker.facing = aimAng;
  }

  if (team === 'home' && !state.lockToPlayerId && !taker.isGk) {
    state.controlledId = taker.id;
  }

  const wallIds: string[] = [];
  const supportIds: string[] = [];

  if (kind === 'penalty') {
    // GK on goal line, all other 19 players outside penalty box & arc
    const oppGk = activeOpp.find((a) => a.isGk);
    if (oppGk) {
      oppGk.x = team === 'home' ? PITCH_W - 0.55 : 0.55;
      oppGk.y = PITCH_H * 0.5;
      oppGk.facing = team === 'home' ? Math.PI : 0;
    }
    const pushX =
      team === 'home'
        ? PITCH_W - (PENALTY_BOX_DEPTH + 1.8)
        : PENALTY_BOX_DEPTH + 1.8;
    [...activeTeam, ...activeOpp].forEach((a, idx) => {
      if (a.id === taker.id || a.id === oppGk?.id || a.isGk) return;
      a.x = clamp(
        pushX + (team === 'home' ? -1 : 1) * (1.2 + (idx % 4) * 1.8),
        PENALTY_BOX_DEPTH + 2.0,
        PITCH_W - (PENALTY_BOX_DEPTH + 2.0)
      );
      a.y = clamp(
        PENALTY_BOX_Y_MIN + ((idx * 6.5) % (PENALTY_BOX_Y_MAX - PENALTY_BOX_Y_MIN)),
        6,
        PITCH_H - 6
      );
      a.facing = team === 'home' ? 0 : Math.PI;
    });
  } else if (kind === 'goal_kick') {
    // Opponents outside penalty area (IFAB Law 16)
    activeOpp.forEach((a) => {
      if (a.isGk) return;
      if (team === 'home' && a.x < PENALTY_BOX_DEPTH + 1.5) a.x = PENALTY_BOX_DEPTH + 2.0;
      if (team === 'away' && a.x > PITCH_W - (PENALTY_BOX_DEPTH + 1.5)) {
        a.x = PITCH_W - (PENALTY_BOX_DEPTH + 2.0);
      }
    });
  } else if (kind === 'corner') {
    // Defenders must be >= 9.15m from corner arc (IFAB Law 17); attackers crowd penalty spot
    activeOpp.forEach((a) => {
      if (a.isGk) return;
      const d = dist(a.x, a.y, cx, cy);
      if (d < CIRCLE_RADIUS + 0.4) {
        const ang = Math.atan2(PITCH_H * 0.5 - cy, (team === 'home' ? PITCH_W - 8 : 8) - cx);
        a.x = clamp(cx + Math.cos(ang) * (CIRCLE_RADIUS + 0.8), 3, PITCH_W - 3);
        a.y = clamp(cy + Math.sin(ang) * (CIRCLE_RADIUS + 0.8), 3, PITCH_H - 3);
      }
    });
    activeTeam
      .filter((a) => a.id !== taker.id && !a.isGk && (a.player.pos === 'DEL' || a.player.pos === 'MED'))
      .slice(0, 4)
      .forEach((att, idx) => {
        att.x = team === 'home' ? PITCH_W - 9.5 - (idx % 2) * 2.6 : 9.5 + (idx % 2) * 2.6;
        att.y = clamp(PITCH_H * 0.5 + (idx - 1.5) * 3.8, PENALTY_BOX_Y_MIN + 3, PENALTY_BOX_Y_MAX - 3);
      });
  } else if (kind === 'free_kick_direct' || kind === 'free_kick_indirect') {
    // 9.15m wall (barrera) when within 38m of opponent goal on 105m FIFA pitch
    const goalDist = dist(cx, cy, atkGoalX, PITCH_H * 0.5);
    const dirX = (atkGoalX - cx) / Math.max(1, goalDist);
    const dirY = (PITCH_H * 0.5 - cy) / Math.max(1, goalDist);
    const perpX = -dirY;
    const perpY = dirX;

    const wallSize = goalDist < 26 ? 4 : goalDist < 34 ? 3 : goalDist < 40 ? 2 : 0;
    const candidates = [...activeOpp]
      .filter((a) => !a.isGk)
      .sort((a, c) => dist(a.x, a.y, cx, cy) - dist(c.x, c.y, cx, cy));

    if (wallSize > 0) {
      candidates.slice(0, wallSize).forEach((def, idx) => {
        const offset = (idx - (wallSize - 1) / 2) * 0.72;
        def.x = clamp(cx + dirX * (CIRCLE_RADIUS + 0.2) + perpX * offset, 2, PITCH_W - 2);
        def.y = clamp(cy + dirY * (CIRCLE_RADIUS + 0.2) + perpY * offset, 2, PITCH_H - 2);
        def.facing = Math.atan2(cy - def.y, cx - def.x);
        wallIds.push(def.id);
      });
    }

    // Position defending GK intelligently on the unwalled/far side of the goal so GK sees around wall
    const defGk = activeOpp.find((a) => a.isGk);
    if (defGk) {
      const defGoalX = atkGoalX;
      const gkDepth = defGoalX === 0 ? 1.4 : PITCH_W - 1.4;
      // Wall covers near post (side of cy relative to goal center); GK shifts toward far/open post
      const ballSideSign = Math.abs(cy - PITCH_H * 0.5) > 1.8 ? Math.sign(cy - PITCH_H * 0.5) : 0;
      const openPostShift = wallSize > 0 ? -ballSideSign * 1.05 : ballSideSign * 0.72;
      defGk.x = gkDepth;
      defGk.y = clamp(PITCH_H * 0.5 + openPostShift, GOAL_Y_MIN + 0.85, GOAL_Y_MAX - 0.85);
      defGk.vx = 0;
      defGk.vy = 0;
      defGk.facing = Math.atan2(cy - defGk.y, cx - defGk.x);
    }

    // Ensure all other opponents respect 9.15m distance
    activeOpp.forEach((a) => {
      if (a.isGk || wallIds.includes(a.id)) return;
      const d = dist(a.x, a.y, cx, cy);
      if (d < CIRCLE_RADIUS + 0.2) {
        const ang = Math.atan2(a.y - cy, a.x - cx);
        a.x = clamp(cx + Math.cos(ang) * (CIRCLE_RADIUS + 0.5), 2, PITCH_W - 2);
        a.y = clamp(cy + Math.sin(ang) * (CIRCLE_RADIUS + 0.5), 2, PITCH_H - 2);
      }
    });

    // Arrange non-controlled teammates into active passing lanes & onside runs
    const forwardDir = team === 'home' ? 1 : -1;
    const onsideLineX = computeFreeKickOnsideLineX(team, cx, activeOpp);
    const clampOnsideX = (rawX: number): number => {
      const safeX =
        team === 'home'
          ? Math.min(rawX, onsideLineX - 1.1, PITCH_W - 5.5)
          : Math.max(rawX, onsideLineX + 1.1, 5.5);
      return clamp(safeX, 4.5, PITCH_W - 4.5);
    };

    // Place short-pass support toward pitch interior so they stay clearly visible in frame
    const interiorSign =
      (PITCH_H * 0.5 - cy) * perpY >= 0 ? 1 : -1;

    const outfieldMates = [...activeTeam]
      .filter((a) => a.id !== taker.id && !a.isGk)
      .sort((a, b) => {
        const scorePos = (p: PitchActor) =>
          p.player.pos === 'MED' ? 0 : p.player.pos === 'DEL' ? 1 : 2;
        const diffPos = scorePos(a) - scorePos(b);
        if (diffPos !== 0) return diffPos;
        return dist(a.x, a.y, cx, cy) - dist(b.x, b.y, cx, cy);
      });

    outfieldMates.forEach((mate, idx) => {
      supportIds.push(mate.id);
      let tx = mate.x;
      let ty = mate.y;

      if (idx === 0) {
        // Short-pass support (apoyo en corto) clear of the wall
        tx = clampOnsideX(cx + dirX * 5.2 + perpX * interiorSign * 7.6);
        ty = clamp(cy + dirY * 5.2 + perpY * interiorSign * 7.6, 5.5, PITCH_H - 5.5);
      } else if (idx === 1) {
        // Opposite-flank / diagonal pass support
        tx = clampOnsideX(cx + dirX * 9.5 - perpX * interiorSign * 10.2);
        ty = clamp(cy + dirY * 9.5 - perpY * interiorSign * 10.2, 5.5, PITCH_H - 5.5);
      } else if (idx >= 2 && idx <= 4) {
        // Attacking runners looking for space along the onside line / box channels
        const channel = idx === 2 ? -1 : idx === 3 ? 0 : 1;
        const aheadDist = Math.min(goalDist - 7.5, 16 + (idx - 2) * 3.8);
        const rawX = cx + dirX * Math.max(8.5, aheadDist) + perpX * channel * 9.2;
        const rawY = PITCH_H * 0.5 + channel * 12.5 + (cy - PITCH_H * 0.5) * 0.25;
        tx = clampOnsideX(rawX);
        ty = clamp(rawY, 6.5, PITCH_H - 6.5);
      } else {
        // Midfield/defensive cover offering safe lateral outlet
        const coverLane = idx % 2 === 0 ? 1 : -1;
        tx = clamp(cx - forwardDir * (7.5 + (idx - 5) * 3.2), 6, PITCH_W - 6);
        ty = clamp(cy + coverLane * (11 + (idx - 5) * 3.5), 7, PITCH_H - 7);
      }

      mate.x = tx;
      mate.y = ty;
      mate.vx = 0;
      mate.vy = 0;
      mate.facing = Math.atan2(cy - mate.y, cx - mate.x);
    });
  }

  let promptText = '';
  if (team === 'home' && !state.coachAutoMode) {
    if (kind === 'penalty')
      promptText = 'CÁMARA DE PENALTI · Apunta ◄/► ▲/▼ · [Q/R] Curva · [Tiro]';
    else if (kind === 'free_kick_direct')
      promptText = 'TIRO LIBRE · [K] Disparar · [J] Pasar al compañero · [L] Cambiar receptor · [Q/R] Curva';
    else if (kind === 'free_kick_indirect')
      promptText = 'LIBRE INDIRECTO · Apunta o pulsa [L] para elegir receptor · [J] Pasar';
    else if (kind === 'corner') promptText = 'CÓRNER · [Tiro] Centro al área · [Pase] En corto';
    else if (kind === 'goal_kick') promptText = 'SAQUE DE PUERTA · [Tiro] Largo · [Pase] En corto';
    else if (kind === 'throw_in') promptText = 'SAQUE DE BANDA · Apunta y pulsa [Pase]';
  } else if (kind === 'penalty' && team === 'away' && !state.coachAutoMode) {
    promptText = 'CÁMARA DEL PORTERO · Mueve ◄/► y elige dirección para lanzarte';
  }

  // Activate independent specialized camera configurations via FutbolCameraSystem
  if (kind === 'penalty') {
    const oppGk = activeOpp.find((a) => a.isGk);
    if (team === 'away' && !state.coachAutoMode && oppGk) {
      futbolCameraSystem.transitionToGoalkeeper(state, {
        gkX: oppGk.x,
        spotX: cx,
      });
    } else {
      futbolCameraSystem.transitionToBehindBall(state, {
        mode: 'penalty',
        spotX: cx,
        spotY: cy,
        goalX: atkGoalX,
        preferredFoot: taker.player.preferredFoot,
      });
    }
  } else if (kind === 'free_kick_direct' || kind === 'free_kick_indirect') {
    futbolCameraSystem.transitionToBehindBall(state, {
      mode: 'free_kick',
      spotX: cx,
      spotY: cy,
      goalX: atkGoalX,
      preferredFoot: taker.player.preferredFoot,
    });
  } else {
    state.cameraCurve = 0;
    state.gkDiveChoice = null;
    state.cameraHoldTimer = 0;
    returnToPlayCamera(state);
  }

  state.setPiece = {
    kind,
    x: cx,
    y: cy,
    team,
    takerId: taker.id,
    wallIds,
    supportIds,
    lockedPassTargetId: null,
    timer: 0,
    maxWait:
      team === 'home' && !state.coachAutoMode
        ? 8.5
        : kind === 'penalty'
        ? !state.coachAutoMode
          ? 2.4
          : 1.45
        : 1.25,
    promptText,
  };

  if (
    (kind === 'free_kick_direct' || kind === 'free_kick_indirect') &&
    team === 'home' &&
    !state.coachAutoMode
  ) {
    const initialTarget = findFreeKickPassTarget(state, state.setPiece, taker);
    state.passTargetId = initialTarget ? initialTarget.id : null;
  } else {
    state.passTargetId = null;
  }

  state.phase = 'set_piece';
  state.eventCalloutText = callout;
  state.eventCalloutTimer = 1.6;
}

function spawnParticles(
  state: MatchRuntimeState,
  x: number,
  y: number,
  count: number,
  color: string,
  speed = 4
): void {
  const profile = PerformanceManager.getProfile();
  const maxAllowed = Math.max(48, profile.maxParticles);
  const scaledCount = Math.max(1, Math.round(count * profile.particleScale));
  for (let i = 0; i < scaledCount; i++) {
    if (state.particles.length >= maxAllowed) break;
    const ang = Math.random() * Math.PI * 2;
    const spd = speed * (0.4 + Math.random() * 0.8);
    state.particles.push({
      x,
      y,
      z: 0.1 + Math.random() * 0.4,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      vz: 1.5 + Math.random() * 3.5,
      life: 0.45 + Math.random() * 0.4,
      maxLife: 0.85,
      color,
      size: 2 + Math.random() * 2.5,
    });
  }
}

function spawnImpactRipple(
  state: MatchRuntimeState,
  x: number,
  y: number,
  z: number,
  maxRadius: number,
  color: string
): void {
  state.impactRipples.push({
    x,
    y,
    z,
    radius: 0.25,
    maxRadius,
    life: 0.34,
    maxLife: 0.34,
    color,
  });
}

function computeFreeKickOnsideLineX(
  team: TeamSide,
  spotX: number,
  activeOpp: PitchActor[]
): number {
  const sortedOpps = [...activeOpp].sort((a, b) => (team === 'home' ? b.x - a.x : a.x - b.x));
  const secondLastOppX = sortedOpps[1]?.x ?? (team === 'home' ? PITCH_W - 6 : 6);
  return team === 'home'
    ? Math.max(PITCH_W * 0.5, secondLastOppX, spotX)
    : Math.min(PITCH_W * 0.5, secondLastOppX, spotX);
}

function isSegmentNearWall(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  wallActors: PitchActor[]
): boolean {
  const abx = bx - ax;
  const aby = by - ay;
  const abLenSq = abx * abx + aby * aby;
  if (abLenSq < 1) return false;

  for (const w of wallActors) {
    const t = clamp(((w.x - ax) * abx + (w.y - ay) * aby) / abLenSq, 0, 1);
    if (t <= 0.08 || t >= 0.94) continue;
    const px = ax + abx * t;
    const py = ay + aby * t;
    if (dist(w.x, w.y, px, py) < 1.65) {
      return true;
    }
  }
  return false;
}

function findFreeKickPassTarget(
  state: MatchRuntimeState,
  sp: SetPieceMeta,
  taker: PitchActor
): PitchActor | null {
  const mates = getActiveActors(state, sp.team).filter(
    (a) => a.id !== taker.id && !a.isGk
  );
  if (mates.length === 0) return null;

  if (sp.lockedPassTargetId) {
    const locked = mates.find((m) => m.id === sp.lockedPassTargetId);
    if (locked) return locked;
  }

  const opps = getActiveActors(state, sp.team === 'home' ? 'away' : 'home');
  const wallActors = opps.filter((o) => sp.wallIds.includes(o.id));
  const onsideLineX = computeFreeKickOnsideLineX(sp.team, sp.x, opps);

  const atkGoalX = sp.team === 'home' ? PITCH_W : 0;
  const basis = futbolCameraSystem.computeGoalFocusBasis(
    sp.x,
    sp.y,
    atkGoalX,
    state.cameraLateral
  );

  // Combine behind-the-ball forward axis with player's left/right screen aim
  const isHuman = sp.team === 'home' && !state.coachAutoMode;
  const screenAimX = isHuman ? state.cameraAimX : 0;
  const rawAimX = basis.fwdX + basis.rightX * screenAimX * 1.3;
  const rawAimY = basis.fwdY + basis.rightY * screenAimX * 1.3;
  const aimLen = Math.max(0.001, Math.hypot(rawAimX, rawAimY));
  const aimDirX = rawAimX / aimLen;
  const aimDirY = rawAimY / aimLen;

  const desiredDist = isHuman
    ? clamp(14 + (state.cameraAimY + 0.55) * 14, 7.5, 34)
    : 15;

  let best: PitchActor | null = null;
  let bestScore = -9999;

  for (const mate of mates) {
    const dx = mate.x - sp.x;
    const dy = mate.y - sp.y;
    const d = Math.hypot(dx, dy);
    if (d < 3.2 || d > 66) continue;

    const dot = (dx / d) * aimDirX + (dy / d) * aimDirY;
    const fwdDot = (dx / d) * basis.fwdX + (dy / d) * basis.fwdY;

    let minOppDist = 14;
    for (const o of opps) {
      const od = dist(mate.x, mate.y, o.x, o.y);
      if (od < minOppDist) minOppDist = od;
    }

    const openBonus = clamp(minOppDist, 0, 10) * 0.28;
    const visibilityBonus = fwdDot > 0.15 ? 0.95 : fwdDot > -0.25 ? 0.25 : -0.65;
    const wallBlocked =
      d < 20 && isSegmentNearWall(sp.x, sp.y, mate.x, mate.y, wallActors);
    const wallPenalty = wallBlocked ? -0.75 : 0;

    const isOffside =
      sp.team === 'home'
        ? mate.x > PITCH_W * 0.5 + 0.3 && mate.x > onsideLineX + 0.35
        : mate.x < PITCH_W * 0.5 - 0.3 && mate.x < onsideLineX - 0.35;
    const onsidePenalty = isOffside ? -2.4 : 0.35;

    const depthMatch = -Math.abs(d - desiredDist) * 0.045;
    const score =
      dot * (isHuman ? 4.2 : 1.8) +
      openBonus +
      visibilityBonus +
      depthMatch +
      wallPenalty +
      onsidePenalty;

    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }

  return best ?? mates[0];
}

export function cycleFreeKickPassTarget(state: MatchRuntimeState): PitchActor | null {
  const sp = state.setPiece;
  if (
    !sp ||
    (sp.kind !== 'free_kick_direct' && sp.kind !== 'free_kick_indirect')
  ) {
    return null;
  }

  const taker = state.actors.find((a) => a.id === sp.takerId);
  if (!taker) return null;

  const atkGoalX = sp.team === 'home' ? PITCH_W : 0;
  const basis = futbolCameraSystem.computeGoalFocusBasis(
    sp.x,
    sp.y,
    atkGoalX,
    state.cameraLateral
  );

  const candidates = getActiveActors(state, sp.team)
    .filter((a) => a.id !== taker.id && !a.isGk)
    .filter((a) => {
      const d = dist(a.x, a.y, sp.x, sp.y);
      return d >= 3.2 && d <= 64;
    })
    .sort((a, b) => {
      const latA = (a.x - sp.x) * basis.rightX + (a.y - sp.y) * basis.rightY;
      const latB = (b.x - sp.x) * basis.rightX + (b.y - sp.y) * basis.rightY;
      return latA - latB;
    });

  if (candidates.length === 0) return null;

  const currentId = sp.lockedPassTargetId ?? state.passTargetId;
  const curIdx = candidates.findIndex((c) => c.id === currentId);
  const next = candidates[(curIdx + 1) % candidates.length];
  sp.lockedPassTargetId = next.id;
  state.passTargetId = next.id;
  return next;
}

function stepFreeKickSupportAI(
  state: MatchRuntimeState,
  sp: SetPieceMeta,
  dt: number
): void {
  const taker = state.actors.find((a) => a.id === sp.takerId);
  if (!taker) return;

  const activeTeam = getActiveActors(state, sp.team);
  const activeOpp = getActiveActors(state, sp.team === 'home' ? 'away' : 'home');
  const atkGoalX = sp.team === 'home' ? PITCH_W : 0;
  const forwardDir = sp.team === 'home' ? 1 : -1;
  const goalDist = dist(sp.x, sp.y, atkGoalX, PITCH_H * 0.5);
  const dirX = (atkGoalX - sp.x) / Math.max(1, goalDist);
  const dirY = (PITCH_H * 0.5 - sp.y) / Math.max(1, goalDist);
  const perpX = -dirY;
  const perpY = dirX;
  const interiorSign = (PITCH_H * 0.5 - sp.y) * perpY >= 0 ? 1 : -1;
  const onsideLineX = computeFreeKickOnsideLineX(sp.team, sp.x, activeOpp);
  const wallActors = activeOpp.filter((o) => sp.wallIds.includes(o.id));

  const clampOnsideX = (rawX: number): number => {
    const safeX =
      sp.team === 'home'
        ? Math.min(rawX, onsideLineX - 1.05, PITCH_W - 4.5)
        : Math.max(rawX, onsideLineX + 1.05, 4.5);
    return clamp(safeX, 3.8, PITCH_W - 3.8);
  };

  const orderedMates =
    sp.supportIds && sp.supportIds.length > 0
      ? sp.supportIds
          .map((id) => activeTeam.find((a) => a.id === id))
          .filter((a): a is PitchActor => Boolean(a && a.id !== taker.id && !a.isGk))
      : activeTeam.filter((a) => a.id !== taker.id && !a.isGk);

  // Move non-controlled attacking teammates to actively seek open passing lanes
  orderedMates.forEach((mate, idx) => {
    let targetX = mate.x;
    let targetY = mate.y;
    let maxSpd = 4.8;

    if (idx === 0) {
      // Short-pass support checking into an open pocket clear of the wall
      const wave = Math.sin(sp.timer * 1.55) * 1.7;
      const depthShift = Math.cos(sp.timer * 1.15) * 1.2;
      targetX = clampOnsideX(
        sp.x + dirX * (5.2 + depthShift) + perpX * (interiorSign * 7.8 + wave)
      );
      targetY = clamp(
        sp.y + dirY * (5.2 + depthShift) + perpY * (interiorSign * 7.8 + wave),
        4.5,
        PITCH_H - 4.5
      );
      maxSpd = 5.4;
    } else if (idx === 1) {
      // Opposite-flank diagonal outlet peeling wide for a clean lane
      const wave = Math.cos(sp.timer * 1.35) * 2.2;
      const depthShift = Math.sin(sp.timer * 1.05) * 1.8;
      targetX = clampOnsideX(
        sp.x + dirX * (10.2 + depthShift) - perpX * (interiorSign * 10.6 + wave)
      );
      targetY = clamp(
        sp.y + dirY * (10.2 + depthShift) - perpY * (interiorSign * 10.6 + wave),
        4.5,
        PITCH_H - 4.5
      );
      maxSpd = 5.6;
    } else if (idx >= 2 && idx <= 4) {
      // Forward & attacking-mid runners making peeling runs along the onside line
      const channel = idx === 2 ? -1 : idx === 3 ? 0 : 1;
      const latOsc = Math.sin(sp.timer * 1.45 + idx * 1.9) * 3.4;
      const fwdOsc = Math.cos(sp.timer * 1.1 + idx * 1.3) * 1.8;
      const aheadDist = Math.min(goalDist - 4.5, 12.5 + (idx - 2) * 3.0 + fwdOsc);
      targetX = clampOnsideX(
        sp.x + dirX * Math.max(7.0, aheadDist) + perpX * (channel * 6.5 + latOsc * 0.45)
      );
      targetY = clamp(
        PITCH_H * 0.5 + channel * 8.6 + latOsc + (sp.y - PITCH_H * 0.5) * 0.22,
        4.5,
        PITCH_H - 4.5
      );
      maxSpd = 6.1;
    } else {
      // Deep support shifting slightly to keep safe back-pass / wide triangle open
      const coverLane = idx % 2 === 0 ? 1 : -1;
      const drift = Math.sin(sp.timer * 1.0 + idx) * 2.1;
      targetX = clamp(sp.x - forwardDir * (7.5 + (idx - 5) * 3.0), 5.5, PITCH_W - 5.5);
      targetY = clamp(sp.y + coverLane * (11.5 + (idx - 5) * 3.2) + drift, 6.5, PITCH_H - 6.5);
      maxSpd = 4.0;
    }

    // Repel away from closest marking defender so teammates genuinely look for open space
    let repelX = 0;
    let repelY = 0;
    for (const opp of activeOpp) {
      if (opp.isGk) continue;
      const ox = mate.x - opp.x;
      const oy = mate.y - opp.y;
      const od = Math.hypot(ox, oy);
      if (od > 0.05 && od < 7.5) {
        const push = (7.5 - od) / 7.5;
        repelX += (ox / od) * push * 3.4;
        repelY += (oy / od) * push * 3.4;
      }
    }

    // Also step laterally out of the defensive wall's passing shadow for short/medium supports
    if (idx <= 1 && isSegmentNearWall(sp.x, sp.y, targetX, targetY, wallActors)) {
      const clearSign = idx === 0 ? interiorSign : -interiorSign;
      repelX += perpX * clearSign * 3.5;
      repelY += perpY * clearSign * 3.5;
    }

    targetX = idx <= 4 ? clampOnsideX(targetX + repelX) : clamp(targetX + repelX, 4.5, PITCH_W - 4.5);
    targetY = clamp(targetY + repelY, 4.5, PITCH_H - 4.5);

    const dx = targetX - mate.x;
    const dy = targetY - mate.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.35) {
      const spd = Math.min(maxSpd, d * 2.4);
      const blend = Math.min(1, dt * 6.5);
      mate.vx += ((dx / d) * spd - mate.vx) * blend;
      mate.vy += ((dy / d) * spd - mate.vy) * blend;
      mate.x = clamp(mate.x + mate.vx * dt, 2.5, PITCH_W - 2.5);
      mate.y = clamp(mate.y + mate.vy * dt, 2.5, PITCH_H - 2.5);
      const curSpd = Math.hypot(mate.vx, mate.vy);
      mate.animPhase += dt * curSpd * 1.35;
      // Face run when moving briskly, glance back toward the ball when checking/ready
      mate.facing =
        curSpd > 2.6
          ? Math.atan2(mate.vy, mate.vx)
          : Math.atan2(sp.y - mate.y, sp.x - mate.x);
    } else {
      mate.vx *= 0.78;
      mate.vy *= 0.78;
      mate.facing = Math.atan2(sp.y - mate.y, sp.x - mate.x);
    }
  });

  // Non-wall defending markers subtly shadow attackers while strictly respecting 9.15m distance
  const nonWallDefenders = activeOpp.filter(
    (o) => !o.isGk && !sp.wallIds.includes(o.id)
  );
  const runners = orderedMates.slice(0, 5);
  nonWallDefenders.forEach((def, idx) => {
    const mark = runners[idx % Math.max(1, runners.length)];
    if (!mark) return;
    const goalX = sp.team === 'home' ? PITCH_W : 0;
    const gx = goalX - mark.x;
    const gy = PITCH_H * 0.5 - mark.y;
    const gd = Math.max(1, Math.hypot(gx, gy));
    let mx = clamp(mark.x + (gx / gd) * 2.4, 3, PITCH_W - 3);
    let my = clamp(mark.y + (gy / gd) * 2.4, 3, PITCH_H - 3);

    // Enforce IFAB 9.15m clearance from the ball
    const bd = dist(mx, my, sp.x, sp.y);
    if (bd < CIRCLE_RADIUS + 0.6) {
      const ang = Math.atan2(my - sp.y, mx - sp.x);
      mx = clamp(sp.x + Math.cos(ang) * (CIRCLE_RADIUS + 0.8), 2.5, PITCH_W - 2.5);
      my = clamp(sp.y + Math.sin(ang) * (CIRCLE_RADIUS + 0.8), 2.5, PITCH_H - 2.5);
    }

    const dx = mx - def.x;
    const dy = my - def.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.45) {
      const spd = Math.min(3.7, d * 1.9);
      const blend = Math.min(1, dt * 5.0);
      def.vx += ((dx / d) * spd - def.vx) * blend;
      def.vy += ((dy / d) * spd - def.vy) * blend;
      let nx = clamp(def.x + def.vx * dt, 2, PITCH_W - 2);
      let ny = clamp(def.y + def.vy * dt, 2, PITCH_H - 2);
      const nd = dist(nx, ny, sp.x, sp.y);
      if (nd < CIRCLE_RADIUS + 0.5) {
        const ang = Math.atan2(ny - sp.y, nx - sp.x);
        nx = clamp(sp.x + Math.cos(ang) * (CIRCLE_RADIUS + 0.55), 2, PITCH_W - 2);
        ny = clamp(sp.y + Math.sin(ang) * (CIRCLE_RADIUS + 0.55), 2, PITCH_H - 2);
      }
      def.x = nx;
      def.y = ny;
      def.animPhase += dt * Math.hypot(def.vx, def.vy) * 1.25;
      def.facing = Math.atan2(sp.y - def.y, sp.x - def.x);
    } else {
      def.vx *= 0.8;
      def.vy *= 0.8;
      def.facing = Math.atan2(sp.y - def.y, sp.x - def.x);
    }
  });
}

function findBestPassTarget(
  state: MatchRuntimeState,
  passer: PitchActor,
  aimX: number,
  aimY: number
): PitchActor | null {
  const mates = getActiveActors(state, passer.team).filter((a) => a.id !== passer.id);
  const hasAim = Math.hypot(aimX, aimY) > 0.2;
  const dirX = hasAim ? aimX / Math.hypot(aimX, aimY) : Math.cos(passer.facing);
  const dirY = hasAim ? aimY / Math.hypot(aimX, aimY) : Math.sin(passer.facing);

  let best: PitchActor | null = null;
  let bestScore = -9999;

  for (const mate of mates) {
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const d = Math.hypot(dx, dy);
    if (d < 2 || d > 94) continue;

    const dot = (dx / d) * dirX + (dy / d) * dirY;
    const forwardBonus = passer.team === 'home' ? dx * 0.035 : -dx * 0.035;
    const gkPenalty = mate.isGk ? -0.55 : 0;
    const score = dot * 3.2 - d * 0.03 + forwardBonus + gkPenalty;

    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function evaluateOffsideAtKick(
  state: MatchRuntimeState,
  passer: PitchActor,
  origin: PlayOrigin
): { suspectIds: string[]; lineX: number } {
  // Law 11 exemptions: no offside directly from throw-in, corner kick, or goal kick
  if (origin === 'throw_in' || origin === 'corner' || origin === 'goal_kick') {
    return { suspectIds: [], lineX: PITCH_W * 0.5 };
  }

  const isHome = passer.team === 'home';
  const opps = getActiveActors(state, isHome ? 'away' : 'home');
  // Sort opponents from defending goal line inward; index 1 = 2nd-last opponent
  const sortedOpps = [...opps].sort((a, b) => (isHome ? b.x - a.x : a.x - b.x));
  const secondLastOppX = sortedOpps[1]?.x ?? (isHome ? PITCH_W - 2 : 2);
  const lineX = isHome
    ? Math.max(PITCH_W * 0.5, secondLastOppX, state.ball.x)
    : Math.min(PITCH_W * 0.5, secondLastOppX, state.ball.x);

  const suspectIds: string[] = [];
  getActiveActors(state, passer.team).forEach((mate) => {
    if (mate.id === passer.id || mate.isGk) return;
    if (isHome) {
      if (mate.x > PITCH_W * 0.5 + 0.3 && mate.x > lineX + 0.55) {
        suspectIds.push(mate.id);
      }
    } else {
      if (mate.x < PITCH_W * 0.5 - 0.3 && mate.x < lineX - 0.55) {
        suspectIds.push(mate.id);
      }
    }
  });

  return { suspectIds, lineX };
}

function executePass(
  state: MatchRuntimeState,
  passer: PitchActor,
  target: PitchActor | null,
  aimX: number,
  aimY: number,
  throughBall = false,
  origin: PlayOrigin = 'open',
  lofted = false
): void {
  const b = state.ball;
  let tx: number;
  let ty: number;

  if (target) {
    const lead = throughBall ? 0.52 : 0.24;
    tx = target.x + target.vx * lead + (throughBall ? (passer.team === 'home' ? 3.2 : -3.2) : 0);
    ty = target.y + target.vy * lead;
  } else {
    const angle = Math.hypot(aimX, aimY) > 0.2 ? Math.atan2(aimY, aimX) : passer.facing;
    tx = passer.x + Math.cos(angle) * (lofted ? 30 : throughBall ? 25 : 20);
    ty = passer.y + Math.sin(angle) * (lofted ? 30 : throughBall ? 25 : 20);
  }

  const offsideEval = evaluateOffsideAtKick(state, passer, origin);

  const dx = tx - b.x;
  const dy = ty - b.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  const passQuality = passer.player.stats.pas / 100;
  const fatiguePenalty = passer.stamina < 32 ? 0.91 : 1.0;
  const traitBoost = passer.player.trait === 'Cerebro' ? 1.06 : 1.0;
  const speed = clamp((lofted ? 18 : 15) + d * 0.72, 16, 36) * (0.92 + passQuality * 0.14) * traitBoost * fatiguePenalty;

  b.vx = (dx / d) * speed;
  b.vy = (dy / d) * speed;
  b.vz = lofted ? 5.8 : origin === 'throw_in' ? 3.4 : d > 26 ? 4.4 : 1.2;
  b.ownerId = null;
  b.pickupCooldown = 0.14;
  b.assisterPlayerId = origin === 'throw_in' ? null : passer.player.id;
  b.lastTouchTeam = passer.team;
  b.lastTouchPlayerId = passer.player.id;
  b.lastPlayOrigin = origin;
  b.touchedSinceRestart = origin === 'open';
  b.offsideSuspectIds = offsideEval.suspectIds;
  b.offsideLineX = offsideEval.lineX;
  b.gkHoldTimer = 0;
  passer.hasBall = false;
  passer.kickTimer = 0.26;
  const isOneTouch =
    passer.anim.action.startsWith('ctrl_receive_') && passer.anim.actionTime < 0.28;
  const inFinalThirdWide =
    (passer.team === 'home' ? passer.x > PITCH_W - 28 : passer.x < 28) &&
    (passer.y < 16 || passer.y > PITCH_H - 16);
  const passAnim = choosePassAnimation({
    passer,
    dx,
    dy,
    distMeters: d,
    throughBall,
    lofted,
    isOneTouch,
    inFinalThirdWide,
    origin,
  });
  triggerActorAnimation(passer.anim, passAnim.action, passAnim.duration, {
    foot: passAnim.foot,
  });

  const pStat = ensureLivePlayerStat(state, passer.player, passer.team, true);
  pStat.passesAttempted += 1;

  if (passer.team === 'home') {
    state.stats.homePasses += 1;
    if (passer.player.isCustomCareer) state.careerPlayerPasses += 1;
    if (target && !state.lockToPlayerId && !target.isGk && !offsideEval.suspectIds.includes(target.id)) {
      state.controlledId = target.id;
    }
  } else {
    state.stats.awayPasses += 1;
  }

  futbolAudio.playKick(lofted ? 0.65 : 0.45);
}

function executeShot(
  state: MatchRuntimeState,
  shooter: PitchActor,
  power: number,
  aimYOffset: number,
  driven = false,
  origin: PlayOrigin = 'open',
  aimElevation?: number,
  isHeader = false
): void {
  const b = state.ball;
  const isHome = shooter.team === 'home';
  const targetGoalX = isHome ? PITCH_W + 0.5 : -0.5;

  const shoAcc = shooter.player.stats.sho / 100;
  const fatigueErr = shooter.stamina < 32 ? 1.38 : 1.0;
  const halfGoalW = (GOAL_Y_MAX - GOAL_Y_MIN) * 0.5;
  const cornerSpread = origin === 'penalty' ? halfGoalW - 0.15 : halfGoalW + 0.1;
  const rawTargetY = PITCH_H * 0.5 + aimYOffset * cornerSpread;
  const inaccuracy =
    (origin === 'penalty'
      ? (1 - shoAcc) * 1.15 * (Math.random() - 0.5)
      : (1 - shoAcc) * 2.8 * (Math.random() - 0.5)) * fatigueErr;
  const targetY = clamp(rawTargetY + inaccuracy, GOAL_Y_MIN - 0.85, GOAL_Y_MAX + 0.85);

  const offsideEval = evaluateOffsideAtKick(state, shooter, origin);

  const dx = targetGoalX - b.x;
  const dy = targetY - b.y;
  const d = Math.max(1, Math.hypot(dx, dy));

  const clampedPower = clamp(power, 0.35, 1);
  const cannonBoost = shooter.player.trait === 'Cañonero' ? 1.08 : 1.0;
  const shotSpeed =
    (27 + clampedPower * 20) * (0.88 + shoAcc * 0.18) * (driven ? 1.09 : 1) * cannonBoost;

  b.vx = (dx / d) * shotSpeed;
  b.vy = (dy / d) * shotSpeed;
  const elevFactor = aimElevation !== undefined ? clamp((aimElevation + 0.75) / 1.75, 0.08, 1) : 0.45;
  b.vz =
    origin === 'penalty'
      ? 0.95 + elevFactor * (2.2 + clampedPower * 1.8)
      : origin === 'free_kick_direct'
      ? 2.4 + elevFactor * (4.0 + clampedPower * 2.4)
      : driven
      ? 1.5 + clampedPower * 1.8
      : 2.1 + clampedPower * 3.7;
  const footSpinBias = shooter.player.preferredFoot === 'Izq' ? -0.9 : 0.9;
  if (origin === 'free_kick_direct' || origin === 'penalty') {
    b.spin =
      Math.abs(state.cameraCurve) > 0.03
        ? state.cameraCurve * 9.5
        : shooter.team === 'away'
        ? aimYOffset * 4.2 + footSpinBias * 0.5
        : 0;
  } else {
    b.spin = aimYOffset * 4.8 + footSpinBias;
  }
  b.ownerId = null;
  b.pickupCooldown = 0.16;
  b.lastTouchTeam = shooter.team;
  b.lastTouchPlayerId = shooter.player.id;
  b.lastPlayOrigin = origin;
  b.touchedSinceRestart = origin === 'open';
  b.offsideSuspectIds = offsideEval.suspectIds;
  b.offsideLineX = offsideEval.lineX;
  b.gkHoldTimer = 0;
  shooter.hasBall = false;
  shooter.kickTimer = 0.34;
  const shotAnim = chooseShotAnimation({
    shooter,
    power: clampedPower,
    distMeters: d,
    ballZ: b.z,
    driven,
    hasCurve: Math.abs(b.spin) > 2.4,
    isHeader,
    aimYOffset,
    origin,
  });
  triggerActorAnimation(shooter.anim, shotAnim.action, shotAnim.duration, {
    foot: shotAnim.foot,
    force: true,
  });
  if (origin === 'free_kick_direct' && state.setPiece?.wallIds?.length) {
    for (const wallId of state.setPiece.wallIds) {
      const wallActor = state.actors.find((a) => a.id === wallId && !a.sentOff);
      if (wallActor) {
        triggerActorAnimation(wallActor.anim, 'sp_wall_jump', 0.58, { force: true });
      }
    }
  }
  state.crowdExcitement = Math.min(1, state.crowdExcitement + 0.35);
  if (clampedPower > 0.78) {
    state.cameraShake = Math.max(state.cameraShake, 0.28);
  }

  const sStat = ensureLivePlayerStat(state, shooter.player, shooter.team, true);
  sStat.shots += 1;
  const shotOnTarget = targetY >= GOAL_Y_MIN && targetY <= GOAL_Y_MAX;
  if (shotOnTarget) sStat.shotsOnTarget += 1;

  const speedKmh = Math.round(shotSpeed * 2.55);
  state.lastShotSpeedKmh = speedKmh;
  if (clampedPower > 0.72) {
    spawnImpactRipple(state, b.x, b.y, b.z, 2.2, shooter.team === 'home' ? '#4ade80' : '#f87171');
  }
  if (speedKmh >= 104 && origin !== 'penalty' && state.eventCalloutTimer <= 0.2) {
    state.eventCalloutText = `¡CAÑONAZO ${speedKmh} KM/H!`;
    state.eventCalloutTimer = 1.15;
  }

  if (shooter.team === 'home') {
    state.stats.homeShots += 1;
    if (shotOnTarget) {
      state.stats.homeShotsOnTarget += 1;
    }
    if (shooter.player.isCustomCareer) state.careerPlayerShots += 1;
  } else {
    state.stats.awayShots += 1;
    if (shotOnTarget) {
      state.stats.awayShotsOnTarget += 1;
    }
  }

  spawnParticles(state, b.x, b.y, 7, state.weather === 'lluvia' ? '#bae6fd' : '#e2e8f0', 3.8);
  futbolAudio.playKick(0.85);
}

function evaluateTackleFoulSeverity(
  state: MatchRuntimeState,
  offender: PitchActor,
  victim: PitchActor,
  ballDist: number,
  bodyDist: number,
  slideImpact: number,
  inBox: boolean
): {
  cardType: 'none' | 'yellow' | 'red';
  calloutLabel: string;
  commentaryDetail: string;
} {
  const isVictimAttackingHome = victim.team === 'home';
  const inOppHalfZone = isVictimAttackingHome ? victim.x > PITCH_W - 35 : victim.x < 35;
  const coveringDefenders = getActiveActors(state, offender.team).filter(
    (a) =>
      !a.isGk &&
      a.id !== offender.id &&
      (isVictimAttackingHome ? a.x > victim.x + 0.5 : a.x < victim.x - 0.5)
  ).length;
  const isDogso = inOppHalfZone && coveringDefenders === 0;

  const dirX = Math.cos(victim.facing);
  const dirY = Math.sin(victim.facing);
  const relX = offender.x - victim.x;
  const relY = offender.y - victim.y;
  const normDist = Math.max(0.01, Math.hypot(relX, relY));
  const approachCos = (relX / normDist) * dirX + (relY / normDist) * dirY;
  const isFromBehind = approachCos < -0.25;
  const nowhereNearBall = bodyDist + 0.12 < ballDist;

  const offStat = ensureLivePlayerStat(state, offender.player, offender.team, true);
  const priorFouls = offStat.foulsCommitted;

  // 1. FIFA Law 12: DOGSO outside penalty area = Direct Red
  if (isDogso && !inBox) {
    return {
      cardType: 'red',
      calloutLabel: `¡ROJA DIRECTA! ${offender.player.name.split(' ')[0].toUpperCase()}`,
      commentaryDetail: `¡TARJETA ROJA DIRECTA para ${offender.player.name} por cortar una ocasión manifiesta de gol!`,
    };
  }

  // 2. Serious Foul Play: Violent high-speed lunge from behind nowhere near the ball = Direct Red
  const isBrutalRed =
    (slideImpact > 16.0 && isFromBehind && nowhereNearBall) ||
    (slideImpact > 17.6 && nowhereNearBall && !inBox);
  if (isBrutalRed) {
    return {
      cardType: 'red',
      calloutLabel: `¡ROJA DIRECTA! ${offender.player.name.split(' ')[0].toUpperCase()}`,
      commentaryDetail: `¡TARJETA ROJA DIRECTA para ${offender.player.name} por entrada muy grave${isFromBehind ? ' por detrás' : ''}!`,
    };
  }

  // 3. FIFA Double Jeopardy: DOGSO inside box while attempting ball = Yellow + Penalty
  if (isDogso && inBox) {
    return {
      cardType: 'yellow',
      calloutLabel: `AMARILLA: ${offender.player.name.split(' ')[0].toUpperCase()}`,
      commentaryDetail: `Tarjeta amarilla para ${offender.player.name} por ocasión manifiesta dentro del área.`,
    };
  }

  // 4. Compute severity score (0 - 100) to distinguish minor fouls (no card) vs reckless/tactical fouls (yellow)
  let severity = clamp((slideImpact - 7.5) * 4.5, 0, 38);
  if (isFromBehind) severity += 24;
  else if (approachCos < 0.15) severity += 10;

  if (nowhereNearBall) severity += 22;
  else if (bodyDist < ballDist) severity += 10;

  const isPromisingAttack = inOppHalfZone && coveringDefenders <= 1;
  if (isPromisingAttack) severity += 20;

  if (state.weather === 'lluvia' && slideImpact > 12.5) severity += 6;
  if (priorFouls >= 2) severity += 32;
  else if (priorFouls === 1) severity += 16;

  severity -= (offender.player.stats.def - 70) * 0.28;
  severity += (Math.random() - 0.5) * 14;

  if (severity >= 52) {
    let reason = 'por entrada temeraria';
    if (priorFouls >= 2) reason = 'por reiteración de faltas';
    else if (isPromisingAttack) reason = 'por cortar un ataque prometedor';
    else if (isFromBehind) reason = 'por entrada por detrás';
    else if (nowhereNearBall) reason = 'por llegar muy tarde al balón';

    return {
      cardType: 'yellow',
      calloutLabel: `AMARILLA: ${offender.player.name.split(' ')[0].toUpperCase()}`,
      commentaryDetail: `Tarjeta amarilla para ${offender.player.name} ${reason}.`,
    };
  }

  const lightReason =
    ballDist < 1.05
      ? `Falta leve de ${offender.player.name} al llegar un instante tarde; el árbitro advierte sin tarjeta.`
      : `Falta de ${offender.player.name} sin gravedad suficiente para amonestación.`;

  return {
    cardType: 'none',
    calloutLabel: 'FALTA • TIRO LIBRE',
    commentaryDetail: lightReason,
  };
}

function issueFoulAndCard(
  state: MatchRuntimeState,
  offender: PitchActor,
  spotX: number,
  spotY: number,
  cardType: 'none' | 'yellow' | 'red',
  reasonLabel?: string,
  commentaryDetail?: string
): void {
  const victimTeam: TeamSide = offender.team === 'home' ? 'away' : 'home';
  const inPenaltyBox = isInsidePenaltyBox(spotX, spotY, offender.team);

  const offStat = ensureLivePlayerStat(state, offender.player, offender.team, true);
  offStat.foulsCommitted += 1;

  if (offender.team === 'home') {
    state.stats.homeFouls += 1;
    if (inPenaltyBox) state.stats.awayPenalties += 1;
    else state.stats.awayFreeKicks += 1;
  } else {
    state.stats.awayFouls += 1;
    if (inPenaltyBox) state.stats.homePenalties += 1;
    else state.stats.homeFreeKicks += 1;
  }

  let finalCardText = '';
  let isSecondYellow = false;

  if (cardType === 'yellow') {
    offender.yellowCards += 1;
    offStat.yellowCards += 1;
    if (offender.team === 'home') state.stats.homeYellowCards += 1;
    else state.stats.awayYellowCards += 1;

    if (offender.yellowCards >= 2) {
      isSecondYellow = true;
      offender.redCard = true;
      offender.sentOff = true;
      offStat.redCards += 1;
      if (offender.team === 'home') state.stats.homeRedCards += 1;
      else state.stats.awayRedCards += 1;
      state.referee.cardColor = 'double_yellow';
      state.referee.cardTimer = 2.6;
      finalCardText = `DOBLE AMARILLA • EXPULSADO ${offender.player.name.split(' ')[0].toUpperCase()}`;
      futbolAudio.playCrowdReaction('boo');
      pushCommentary(
        state,
        `¡Segunda amarilla y EXPULSIÓN para ${offender.player.name}! Su equipo se queda con uno menos.`,
        'card'
      );
    } else {
      state.referee.cardColor = 'yellow';
      state.referee.cardTimer = 2.1;
      finalCardText = `AMARILLA: ${offender.player.name.split(' ')[0].toUpperCase()}`;
      futbolAudio.playCrowdReaction('boo');
      pushCommentary(
        state,
        commentaryDetail ?? `Tarjeta amarilla para ${offender.player.name}.`,
        'card'
      );
    }
  } else if (cardType === 'red') {
    offender.redCard = true;
    offender.sentOff = true;
    offStat.redCards += 1;
    if (offender.team === 'home') state.stats.homeRedCards += 1;
    else state.stats.awayRedCards += 1;
    state.referee.cardColor = 'red';
    state.referee.cardTimer = 2.8;
    finalCardText = `¡ROJA DIRECTA! ${offender.player.name.split(' ')[0].toUpperCase()}`;
    futbolAudio.playCrowdReaction('boo');
    pushCommentary(
      state,
      commentaryDetail ?? `¡TARJETA ROJA DIRECTA para ${offender.player.name}!`,
      'card'
    );
  } else {
    pushCommentary(
      state,
      commentaryDetail ?? reasonLabel ?? `Falta cometida por ${offender.player.name} (sin tarjeta).`,
      'info'
    );
  }

  state.referee.gesture =
    cardType !== 'none' ? 'card' : inPenaltyBox ? 'penalty_point' : 'point_foul';
  state.referee.gestureTimer = cardType !== 'none' || inPenaltyBox ? 2.5 : 1.9;
  triggerActorAnimation(offender.anim, 'foul_complain', 0.95);

  // If controlled home player got sent off, switch to an active teammate
  if (offender.sentOff && offender.id === state.controlledId) {
    const nextCtrl = getActiveActors(state, 'home').find((a) => !a.isGk);
    if (nextCtrl) state.controlledId = nextCtrl.id;
  }

  // IFAB Law 3: A match may not continue if either team has fewer than 7 players
  if (getActiveActors(state, offender.team).length < 7) {
    state.forfeitedBy = offender.team;
    if (offender.team === 'home') {
      state.awayScore = Math.max(state.awayScore, state.homeScore + 3);
    } else {
      state.homeScore = Math.max(state.homeScore, state.awayScore + 3);
    }
    refreshLivePlayerRatings(state);
    state.eventCalloutText = 'PARTIDO SUSPENDIDO (<7 JUGADORES)';
    state.eventCalloutTimer = 3.0;
    enterFulltimePhase(state);
    pushCommentary(
      state,
      `Regla 3: ${offender.team === 'home' ? state.homeClub.name : state.awayClub.name} queda con menos de 7 jugadores. Partido finalizado.`,
      'card'
    );
    return;
  }

  addStoppageTime(state, cardType === 'none' ? 0.35 : 0.75);
  futbolAudio.playWhistle('foul');

  if (inPenaltyBox) {
    const penX = victimTeam === 'home' ? PITCH_W - PENALTY_SPOT_DIST : PENALTY_SPOT_DIST;
    const penY = PITCH_H * 0.5;
    const callout = isSecondYellow || cardType === 'red'
      ? `¡PENALTI Y ROJA! (${offender.player.name.split(' ')[0]})`
      : '¡PENALTI SEÑALADO!';
    pushCommentary(
      state,
      `¡PENALTI a favor de ${victimTeam === 'home' ? state.homeClub.shortName : state.awayClub.shortName}!`,
      'info'
    );
    setupSetPiece(state, 'penalty', penX, penY, victimTeam, callout);
    if (!state.freeKickChallenge) {
      if (cardType !== 'none') {
        startMatchCinematic(state, {
          type: isSecondYellow
            ? 'double_yellow_card'
            : cardType === 'red'
            ? 'red_card'
            : 'yellow_card',
          team: offender.team,
          primaryActor: offender,
          spotX,
          spotY,
          reasonText: reasonLabel || 'Falta en el área (Penalti)',
          restoreSetPieceCamera: true,
          followUpType: 'penalty_prep',
        });
      } else {
        startMatchCinematic(state, {
          type: 'penalty_prep',
          team: victimTeam,
          spotX: penX,
          spotY: penY,
          restoreSetPieceCamera: true,
        });
      }
    }
  } else {
    const callout = finalCardText || reasonLabel || 'TIRO LIBRE DIRECTO';
    setupSetPiece(state, 'free_kick_direct', spotX, spotY, victimTeam, callout);
    if (!state.freeKickChallenge) {
      const atkGoalX = victimTeam === 'home' ? PITCH_W : 0;
      const goalDist = dist(spotX, spotY, atkGoalX, PITCH_H * 0.5);
      if (cardType !== 'none') {
        startMatchCinematic(state, {
          type: isSecondYellow
            ? 'double_yellow_card'
            : cardType === 'red'
            ? 'red_card'
            : 'yellow_card',
          team: offender.team,
          primaryActor: offender,
          spotX,
          spotY,
          reasonText: reasonLabel || 'Entrada imprudente',
          restoreSetPieceCamera: true,
          followUpType: goalDist < 32 ? 'free_kick_prep' : null,
        });
      } else if (goalDist < 36) {
        startMatchCinematic(state, {
          type: 'free_kick_prep',
          team: victimTeam,
          spotX,
          spotY,
          restoreSetPieceCamera: true,
        });
      } else {
        startMatchCinematic(state, {
          type: 'foul',
          team: offender.team,
          primaryActor: offender,
          spotX,
          spotY,
          reasonText: reasonLabel || 'Tiro libre directo',
          restoreSetPieceCamera: true,
        });
      }
    }
  }
}

function getDynamicTargetPos(
  state: MatchRuntimeState,
  actor: PitchActor,
  possessingTeam: TeamSide | null
): { x: number; y: number } {
  const isHome = actor.team === 'home';
  const tactic = isHome ? state.homeTactic : state.awayTactic;
  const tMeta = TACTIC_META[tactic];
  const ballX = state.ball.x;
  const ballY = state.ball.y;

  if (actor.isGk) {
    const goalLineX = isHome ? 0 : PITCH_W;
    const goalCenterY = PITCH_H * 0.5;
    const towardField = isHome ? 1 : -1;
    const distBallToGoal = Math.hypot(ballX - goalLineX, ballY - goalCenterY);

    // Angle bisector between the ball and both goalposts (real goalkeeper positioning geometry)
    const vTopX = goalLineX - ballX;
    const vTopY = GOAL_Y_MIN - ballY;
    const vBotX = goalLineX - ballX;
    const vBotY = GOAL_Y_MAX - ballY;
    const lenTop = Math.max(0.1, Math.hypot(vTopX, vTopY));
    const lenBot = Math.max(0.1, Math.hypot(vBotX, vBotY));
    const bisX = vTopX / lenTop + vBotX / lenBot;
    const bisY = vTopY / lenTop + vBotY / lenBot;
    const bisLen = Math.max(0.01, Math.hypot(bisX, bisY));
    const uBisX = bisX / bisLen;
    const uBisY = bisY / bisLen;

    // Adaptive depth off the goal line:
    // - Sweeper-keeper high position when ball is far upfield
    // - Mid-box angle narrowing when opponent approaches
    // - Tighter near-post coverage when ball is near the byline/wings
    const wideAngleFactor = clamp((Math.abs(ballY - goalCenterY) - 8) / 14, 0, 1);
    let desiredDepth: number;
    if (distBallToGoal > 45) {
      desiredDepth = 9.5 + (possessingTeam === actor.team ? 2.0 : 0);
    } else if (distBallToGoal > 28) {
      desiredDepth = 5.0 + ((distBallToGoal - 28) / 17) * 4.5;
    } else if (distBallToGoal > 14) {
      desiredDepth = 2.6 + ((distBallToGoal - 14) / 14) * 2.4;
    } else {
      desiredDepth = 1.4 + (distBallToGoal / 14) * 1.2;
    }
    // Pull closer to the line when ball is wide near the byline to prevent near-post chips/cutbacks
    desiredDepth = Math.max(1.25, desiredDepth * (1 - wideAngleFactor * 0.34));
    desiredDepth = Math.min(desiredDepth, PENALTY_BOX_DEPTH - 1.0);

    // Project along inverse bisector from goal center toward the ball to stand squarely on the shot bisector
    const targetX = goalLineX + towardField * desiredDepth;
    const dxFromBall = targetX - ballX;
    let bisectorY = goalCenterY + (ballY - goalCenterY) * 0.44;
    if (Math.abs(uBisX) > 0.15) {
      const t = dxFromBall / uBisX;
      if (t > 0 && t < 70) {
        bisectorY = ballY + uBisY * t;
      }
    }

    // Clamp inside goalmouth margin (slightly wider when stepping out as sweeper-keeper)
    const yMargin = desiredDepth > 6.5 ? 2.2 : 0.35;
    const trackY = clamp(
      bisectorY,
      GOAL_Y_MIN - yMargin,
      GOAL_Y_MAX + yMargin
    );
    return { x: targetX, y: trackY };
  }

  const ballShiftX = (ballX - PITCH_W * 0.5) * 0.42;
  const ballShiftY = (ballY - PITCH_H * 0.5) * 0.25;
  const attackPush =
    possessingTeam === actor.team
      ? (isHome ? 1 : -1) * 10 * tMeta.attackBias
      : possessingTeam && possessingTeam !== actor.team
      ? (isHome ? -1 : 1) * 6 * (2 - tMeta.pressBias)
      : 0;

  let tx = actor.homeAnchorX + ballShiftX + attackPush;
  let ty = actor.homeAnchorY + ballShiftY;

  if (possessingTeam === actor.team && actor.player.pos === 'DEL') {
    tx += (isHome ? 1 : -1) * 6.5;
    // Slight offside-line awareness (still leaves realistic occasional mistimed runs!)
    const opps = getActiveActors(state, isHome ? 'away' : 'home');
    const sorted = [...opps].sort((a, b) => (isHome ? b.x - a.x : a.x - b.x));
    const lineX = sorted[1]?.x ?? (isHome ? PITCH_W - 8 : 8);
    if (isHome && tx > lineX + 1.2) tx = lineX + 0.2;
    if (!isHome && tx < lineX - 1.2) tx = lineX - 0.2;
  }

  return {
    x: clamp(tx, 6, PITCH_W - 6),
    y: clamp(ty, 4, PITCH_H - 4),
  };
}

interface GkBallPrediction {
  reachesPlane: boolean;
  predY: number;
  predZ: number;
  timeToPlane: number;
  landingX: number;
  landingY: number;
  landingTime: number;
  isCross: boolean;
}

/**
 * Predicts curved 3D ball trajectory (including Magnus spin, gravity, and air drag)
 * for intelligent goalkeeper diving, shot anticipation, and cross claiming.
 */
function predictBallInterceptForGk(
  state: MatchRuntimeState,
  gk: PitchActor
): GkBallPrediction {
  const b = state.ball;
  const isHome = gk.team === 'home';
  const planeX = isHome ? Math.max(1.4, Math.min(gk.x, 4.5)) : Math.min(PITCH_W - 1.4, Math.max(gk.x, PITCH_W - 4.5));

  let px = b.x;
  let py = b.y;
  let pz = b.z;
  let vx = b.vx;
  let vy = b.vy;
  let vz = b.vz;
  let spin = b.spin;

  const stepDt = 0.04;
  let reachesPlane = false;
  let predY = b.y;
  let predZ = b.z;
  let timeToPlane = 99;
  let landingX = b.x;
  let landingY = b.y;
  let landingTime = 99;
  let landed = pz <= 0.15;

  for (let i = 1; i <= 30; i++) {
    const prevX = px;
    const prevY = py;
    const prevZ = pz;
    px += vx * stepDt;
    py += vy * stepDt;
    pz += vz * stepDt;

    if (Math.abs(spin) > 0.05) {
      const spd = Math.hypot(vx, vy);
      if (spd > 5) {
        const perpX = -vy / spd;
        const perpY = vx / spd;
        vx += perpX * spin * stepDt * 2.4;
        vy += perpY * spin * stepDt * 2.4;
      }
      spin *= Math.pow(0.96, stepDt * 60);
    }

    if (pz > 0) {
      vz -= 15.5 * stepDt;
      if (pz <= 0) {
        pz = 0;
        if (!landed) {
          landed = true;
          landingX = px;
          landingY = py;
          landingTime = i * stepDt;
        }
        vz = Math.abs(vz) > 2.1 ? -vz * 0.48 : 0;
      }
    }

    const drag = pz > 0.15 ? 0.992 : state.weather === 'lluvia' ? 0.982 : 0.972;
    const dragPow = Math.pow(drag, stepDt * 60);
    vx *= dragPow;
    vy *= dragPow;

    if (!reachesPlane) {
      const crossed = isHome
        ? prevX >= planeX && px <= planeX
        : prevX <= planeX && px >= planeX;
      if (crossed) {
        const frac = Math.abs(px - prevX) > 0.001 ? (planeX - prevX) / (px - prevX) : 0;
        reachesPlane = true;
        predY = prevY + (py - prevY) * frac;
        predZ = Math.max(0, prevZ + (pz - prevZ) * frac);
        timeToPlane = (i - 1 + frac) * stepDt;
      }
    }
  }

  if (!landed) {
    landingX = px;
    landingY = py;
    landingTime = 1.2;
  }

  const isCross =
    b.z > 1.15 &&
    Math.abs(b.vy) > 5.5 &&
    isInsidePenaltyBox(landingX, landingY, gk.team);

  return {
    reachesPlane,
    predY,
    predZ,
    timeToPlane,
    landingX,
    landingY,
    landingTime,
    isCross,
  };
}

/**
 * Evaluates all teammates to pick the smartest goalkeeper distribution:
 * fast counter-attack launches, safe open fullbacks, or pressure-relief clearances.
 */
function chooseSmartGkDistributionTarget(
  state: MatchRuntimeState,
  gk: PitchActor,
  underHeavyPressure: boolean
): { target: PitchActor | null; lofted: boolean; throughBall: boolean } {
  const isHome = gk.team === 'home';
  const forwardDir = isHome ? 1 : -1;
  const mates = getActiveActors(state, gk.team).filter((a) => !a.isGk);
  const opps = getActiveActors(state, isHome ? 'away' : 'home');

  let bestTarget: PitchActor | null = null;
  let bestScore = -9999;
  let bestLofted = false;
  let bestThrough = false;

  for (const mate of mates) {
    const d = dist(gk.x, gk.y, mate.x, mate.y);
    if (d < 5) continue;

    // Nearest opponent marking this teammate
    let minOppToMate = 99;
    for (const opp of opps) {
      const od = dist(opp.x, opp.y, mate.x, mate.y);
      if (od < minOppToMate) minOppToMate = od;
    }

    // Check if passing lane is blocked by an opponent (relevant for ground/low passes)
    let laneBlocked = false;
    const dx = mate.x - gk.x;
    const dy = mate.y - gk.y;
    const lenSq = Math.max(1, dx * dx + dy * dy);
    for (const opp of opps) {
      const t = clamp(((opp.x - gk.x) * dx + (opp.y - gk.y) * dy) / lenSq, 0, 1);
      if (t > 0.08 && t < 0.92) {
        const projX = gk.x + dx * t;
        const projY = gk.y + dy * t;
        if (dist(opp.x, opp.y, projX, projY) < 2.6) {
          laneBlocked = true;
          break;
        }
      }
    }

    const forwardGain = (mate.x - gk.x) * forwardDir;
    const openSpaceBonus = clamp(minOppToMate, 0, 14) * 2.6;
    const dangerPenalty = minOppToMate < 4.5 ? -36 : minOppToMate < 7.5 ? -14 : 0;
    const isLongBall = d > 27;
    const lanePenalty = laneBlocked && !isLongBall ? -28 : 0;

    // Counter-attack opportunity: fast winger/striker in space upfield!
    const isCounter =
      (mate.player.pos === 'DEL' || mate.player.pos === 'MED') &&
      forwardGain > 26 &&
      minOppToMate > 6.5;
    const counterBonus = isCounter ? 18 : 0;

    // Wide fullbacks/midfielders are safer outlets than crowded central defenders
    const widthBonus = Math.abs(mate.y - PITCH_H * 0.5) > 12 ? 7 : 0;
    const pressureLongBonus = underHeavyPressure && isLongBall ? 15 : 0;

    const score =
      openSpaceBonus +
      dangerPenalty +
      lanePenalty +
      counterBonus +
      widthBonus +
      pressureLongBonus +
      forwardGain * 0.32 -
      Math.abs(d - 22) * 0.28;

    if (score > bestScore) {
      bestScore = score;
      bestTarget = mate;
      bestLofted = isLongBall || laneBlocked || underHeavyPressure;
      bestThrough = isCounter && minOppToMate > 8.5;
    }
  }

  return { target: bestTarget, lofted: bestLofted, throughBall: bestThrough };
}

function updateGoalkeeper(
  state: MatchRuntimeState,
  gk: PitchActor,
  dt: number
): void {
  const isHome = gk.team === 'home';
  const oppTeam: TeamSide = isHome ? 'away' : 'home';
  const b = state.ball;
  const goalLineX = isHome ? 0 : PITCH_W;
  const towardField = isHome ? 1 : -1;

  // Skill scaling (stats + Felino trait + match difficulty)
  const felinoBonus = gk.player.trait === 'Felino' ? 0.14 : 0;
  const defNorm = clamp((gk.player.stats.def - 60) / 39, 0, 1);
  const pacNorm = clamp((gk.player.stats.pac - 50) / 49, 0, 1);
  const diffSkill =
    state.difficulty === 'leyenda'
      ? 1.14
      : state.difficulty === 'aficionado'
      ? 0.88
      : 1.02;
  const gkReflexFactor = clamp((0.86 + defNorm * 0.24 + felinoBonus) * diffSkill, 0.78, 1.32);

  // 1. Active Dive Steering — move explosively toward intercept plane without overshooting
  if (gk.diveTimer > 0) {
    gk.diveTimer -= dt;
    const diveSpeed = (8.6 + pacNorm * 2.2 + (gk.player.trait === 'Felino' ? 0.8 : 0)) * (isHome ? 1.04 : diffSkill);
    const pred = b.ownerId === null ? predictBallInterceptForGk(state, gk) : null;
    if (pred && pred.reachesPlane && pred.timeToPlane < 0.7) {
      const targetY = clamp(pred.predY, GOAL_Y_MIN - 0.8, GOAL_Y_MAX + 0.8);
      const remDy = targetY - gk.y;
      const stepY = Math.sign(remDy) * Math.min(Math.abs(remDy), diveSpeed * dt);
      gk.y = clamp(gk.y + stepY, GOAL_Y_MIN - 1.1, GOAL_Y_MAX + 1.1);
    } else {
      gk.y = clamp(gk.y + gk.diveDir * diveSpeed * dt, GOAL_Y_MIN - 1.1, GOAL_Y_MAX + 1.1);
    }
    gk.vx = 0;
    gk.vy = gk.diveDir * diveSpeed;
    return;
  }

  // 2. Intelligent Ball Distribution when GK has possession
  if (b.ownerId === gk.id) {
    const gkInBox = isInsidePenaltyBox(gk.x, gk.y, gk.team);
    const opps = getActiveActors(state, oppTeam);
    const nearestOppDist = opps.reduce(
      (minD, o) => Math.min(minD, dist(gk.x, gk.y, o.x, o.y)),
      99
    );
    const underHeavyPressure = nearestOppDist < 6.5 || !gkInBox;

    // Step slightly forward inside the box before distributing (like a real keeper scanning the pitch)
    if (gkInBox && !underHeavyPressure && Math.abs(gk.x - goalLineX) < 11.5) {
      gk.x += towardField * 2.8 * dt;
      gk.facing = isHome ? 0 : Math.PI;
    }

    gk.kickTimer += dt;
    const releaseDelay = underHeavyPressure ? 0.28 : 0.72;
    if (gk.kickTimer > releaseDelay) {
      const distPlan = chooseSmartGkDistributionTarget(state, gk, underHeavyPressure);
      const fallbackAimX = towardField;
      const fallbackAimY = gk.y < PITCH_H * 0.5 ? -0.35 : 0.35;
      executePass(
        state,
        gk,
        distPlan.target,
        fallbackAimX,
        fallbackAimY,
        distPlan.throughBall,
        'open',
        distPlan.lofted
      );
      gk.kickTimer = 0.16;
    }
    return;
  }

  // Can only dive with hands INSIDE own penalty area (IFAB Law 12)
  const gkInBox = isInsidePenaltyBox(gk.x, gk.y, gk.team);
  const movingTowardUs = isHome ? b.vx < -6.5 : b.vx > 6.5;
  const ballSpeed = Math.hypot(b.vx, b.vy);

  // 3. Curved-Trajectory Shot Prediction & Reflex Diving
  if (gkInBox && b.ownerId === null && movingTowardUs && ballSpeed > 10) {
    const pred = predictBallInterceptForGk(state, gk);
    const onFrame =
      pred.reachesPlane &&
      pred.predY >= GOAL_Y_MIN - 1.45 &&
      pred.predY <= GOAL_Y_MAX + 1.45 &&
      pred.predZ <= GOAL_HEIGHT + 0.75;

    if (onFrame && pred.timeToPlane > 0.02 && pred.timeToPlane < 1.05) {
      const clampedTargetY = clamp(pred.predY, GOAL_Y_MIN - 0.5, GOAL_Y_MAX + 0.5);
      const dy = clampedTargetY - gk.y;
      const absDy = Math.abs(dy);
      const maxDiveReach = 5.4 + defNorm * 1.4 + (gk.player.trait === 'Felino' ? 0.6 : 0);

      // Dive aggressively when shot is arriving soon and requires a stretch
      const reactionWindow = 0.58 * gkReflexFactor;
      if (absDy > 0.55 && absDy < maxDiveReach && pred.timeToPlane <= reactionWindow) {
        gk.diveDir = Math.sign(dy);
        gk.diveTimer = clamp(pred.timeToPlane + 0.12, 0.28, 0.48);
        const diveAction: AnimActionId =
          pred.predZ > 2.05
            ? 'gk_dive_up'
            : pred.predZ > 1.2
            ? gk.diveDir < 0
              ? 'gk_dive_high_left'
              : 'gk_dive_high_right'
            : pred.predZ < 0.55
            ? gk.diveDir < 0
              ? 'gk_dive_low_left'
              : 'gk_dive_low_right'
            : gk.diveDir < 0
            ? 'gk_dive_left'
            : 'gk_dive_right';
        triggerActorAnimation(gk.anim, diveAction, gk.diveTimer + 0.14, { force: true });
        return;
      }

      // If shot is further away (> reactionWindow), sprint laterally to get set behind the line of the ball!
      const sprintYSpd = (8.8 + pacNorm * 2.2) * gkReflexFactor;
      if (absDy > 0.2) {
        gk.vy = Math.sign(dy) * Math.min(sprintYSpd, absDy * 8.5);
        gk.vx = 0;
        gk.y = clamp(gk.y + gk.vy * dt, GOAL_Y_MIN - 0.8, GOAL_Y_MAX + 0.8);
        gk.facing = Math.atan2(b.y - gk.y, b.x - gk.x);
        gk.animPhase += dt * 9;
        return;
      }
    }
  }

  // Determine active tactical target: Cross Claim -> 1v1 Rush-Out -> Sweeper Loose Ball -> Bisector Positioning
  let targetX: number;
  let targetY: number;
  let urgencyBoost = 1.0;

  const owner = b.ownerId ? state.actors.find((a) => a.id === b.ownerId && !a.sentOff) ?? null : null;
  const activeOpps = getActiveActors(state, oppTeam);
  const activeMates = getActiveActors(state, gk.team).filter((a) => !a.isGk);

  let handledSpecial = false;

  // 4. Aerial Cross Claiming (Salida por alto en centros al área chica)
  if (!owner && b.z > 1.15 && b.lastTouchTeam !== gk.team) {
    const pred = predictBallInterceptForGk(state, gk);
    const landingInClaimZone =
      pred.isCross &&
      Math.abs(pred.landingX - goalLineX) < 11.5 &&
      pred.landingY > GOAL_Y_MIN - 6.5 &&
      pred.landingY < GOAL_Y_MAX + 6.5;

    if (landingInClaimZone && pred.landingTime < 1.05) {
      const gkDistToLand = dist(gk.x, gk.y, pred.landingX, pred.landingY);
      const nearestOppToLand = activeOpps.reduce(
        (m, o) => Math.min(m, dist(o.x, o.y, pred.landingX, pred.landingY)),
        99
      );
      const gkReachTime = gkDistToLand / (8.4 + pacNorm * 1.8);
      if (gkReachTime <= pred.landingTime + 0.14 && gkDistToLand < nearestOppToLand + 2.4) {
        targetX = pred.landingX;
        targetY = pred.landingY;
        urgencyBoost = 1.24;
        handledSpecial = true;
      }
    }
  }

  // 5. 1v1 Breakaway Rush-Out (Achique en mano a mano)
  if (!handledSpecial && owner && owner.team === oppTeam) {
    const ownerDistToGoal = Math.hypot(owner.x - goalLineX, owner.y - PITCH_H * 0.5);
    const ownerInThreatZone =
      Math.abs(owner.x - goalLineX) < PENALTY_BOX_DEPTH + 4.5 &&
      Math.abs(owner.y - PITCH_H * 0.5) < 20;

    // Check if any outfield defender is goal-side of the attacker
    const hasDefenderBetween = activeMates.some((def) => {
      const defGoalDist = Math.abs(def.x - goalLineX);
      const ownGoalDist = Math.abs(owner.x - goalLineX);
      return defGoalDist < ownGoalDist + 1.5 && dist(def.x, def.y, owner.x, owner.y) < 7.5;
    });

    if (ownerInThreatZone && !hasDefenderBetween && ownerDistToGoal < 23) {
      // Rush out aggressively along the ball-to-goal line to cut down the shooting angle!
      const rushFrac = ownerDistToGoal < 12 ? 0.58 : 0.42;
      const rawRushX = goalLineX + (owner.x - goalLineX) * rushFrac;
      const rawRushY = PITCH_H * 0.5 + (owner.y - PITCH_H * 0.5) * rushFrac;
      // Stay inside penalty box while rushing so hands remain legal
      targetX = isHome
        ? clamp(rawRushX, 2.2, PENALTY_BOX_DEPTH - 1.0)
        : clamp(rawRushX, PITCH_W - (PENALTY_BOX_DEPTH - 1.0), PITCH_W - 2.2);
      targetY = clamp(rawRushY, PENALTY_BOX_Y_MIN + 2.5, PENALTY_BOX_Y_MAX - 2.5);
      urgencyBoost = 1.26;
      handledSpecial = true;
    }
  }

  // 6. Sweeper-Keeper Loose Ball Interception (inside box or clear sweeper ball just outside)
  if (!handledSpecial && !owner && ballSpeed < 19) {
    const ballInOwnBox = isInsidePenaltyBox(b.x, b.y, gk.team);
    const ballInSweeperZone =
      Math.abs(b.x - goalLineX) < PENALTY_BOX_DEPTH + 10 &&
      Math.abs(b.y - PITCH_H * 0.5) < 24;

    if (ballInOwnBox || ballInSweeperZone) {
      const gkDist = dist(gk.x, gk.y, b.x, b.y);
      const nearestOppDist = activeOpps.reduce(
        (m, o) => Math.min(m, dist(o.x, o.y, b.x, b.y)),
        99
      );
      const nearestMateDist = activeMates.reduce(
        (m, a) => Math.min(m, dist(a.x, a.y, b.x, b.y)),
        99
      );

      const canSafelyClaim =
        (ballInOwnBox && gkDist < nearestOppDist + 1.8 && gkDist < 14) ||
        (!ballInOwnBox && gkDist < nearestOppDist - 3.5 && gkDist < nearestMateDist - 2.0 && gkDist < 16);

      if (canSafelyClaim) {
        targetX = b.x + b.vx * 0.16;
        targetY = b.y + b.vy * 0.16;
        urgencyBoost = 1.22;
        handledSpecial = true;
      }
    }
  }

  // 7. Default Smart Angle-Bisector Positioning
  if (!handledSpecial) {
    const baseTarget = getDynamicTargetPos(
      state,
      gk,
      owner ? owner.team : null
    );
    targetX = baseTarget.x;
    targetY = baseTarget.y;
  }

  const dx = targetX! - gk.x;
  const dy = targetY! - gk.y;
  const d = Math.hypot(dx, dy);
  const maxSpd = (7.4 + pacNorm * 2.2) * urgencyBoost * (isHome ? 1.02 : diffSkill);
  if (d > 0.18) {
    const spd = Math.min(maxSpd, d * 6.2);
    gk.vx = (dx / d) * spd;
    gk.vy = (dy / d) * spd;
    gk.x = clamp(gk.x + gk.vx * dt, 1.1, PITCH_W - 1.1);
    gk.y = clamp(gk.y + gk.vy * dt, 2.5, PITCH_H - 2.5);
    gk.facing = Math.atan2(b.y - gk.y, b.x - gk.x);
    gk.animPhase += dt * (6 + spd * 0.55);
  } else {
    gk.vx = 0;
    gk.vy = 0;
    gk.facing = Math.atan2(b.y - gk.y, b.x - gk.x);
  }
}

function updateOutfieldAi(
  state: MatchRuntimeState,
  actor: PitchActor,
  closestChaserId: string | null,
  dt: number
): void {
  const b = state.ball;
  const isHome = actor.team === 'home';
  const owner = b.ownerId ? state.actors.find((a) => a.id === b.ownerId) ?? null : null;
  const possessingTeam = owner ? owner.team : null;
  const diffScale =
    state.difficulty === 'aficionado' ? 0.85 : state.difficulty === 'leyenda' ? 1.15 : 1.0;

  const fatigueScale = 0.78 + 0.22 * (actor.stamina / 100);
  const rainAccelScale = state.weather === 'lluvia' ? 0.86 : 1.0;
  const baseSpeed =
    (7.2 + (actor.player.stats.pac / 100) * 3.2) *
    (isHome ? 1 : diffScale) *
    fatigueScale;

  if (b.ownerId === actor.id) {
    const goalX = isHome ? PITCH_W : 0;
    const goalY = PITCH_H * 0.5;
    const distGoal = dist(actor.x, actor.y, goalX, goalY);
    const inFinalThird = isHome ? actor.x > PITCH_W - 22 : actor.x < 22;
    const onWing = actor.y < 14 || actor.y > PITCH_H - 14;

    // Realistic wing cross toward penalty spot when deep on flanks
    if (inFinalThird && onWing && Math.random() < 0.065) {
      const boxTarget =
        getActiveActors(state, actor.team)
          .filter((m) => m.id !== actor.id && !m.isGk && (m.player.pos === 'DEL' || m.player.pos === 'MED'))
          .sort(
            (m1, m2) =>
              dist(m1.x, m1.y, isHome ? PITCH_W - PENALTY_SPOT_DIST : PENALTY_SPOT_DIST, goalY) -
              dist(m2.x, m2.y, isHome ? PITCH_W - PENALTY_SPOT_DIST : PENALTY_SPOT_DIST, goalY)
          )[0] ?? null;
      if (boxTarget) {
        executePass(state, actor, boxTarget, isHome ? 1 : -1, 0, true, 'open', true);
        return;
      }
    }

    if (distGoal < 30) {
      const shootChance = (distGoal < 19 ? 0.085 : 0.032) * (isHome ? 1 : diffScale);
      if (Math.random() < shootChance) {
        const aimCorner = Math.random() < 0.5 ? -0.76 : 0.76;
        executeShot(state, actor, 0.7 + Math.random() * 0.25, aimCorner);
        return;
      }
    }

    const nearestOppDist = getActiveActors(state, isHome ? 'away' : 'home')
      .reduce((min, o) => Math.min(min, dist(actor.x, actor.y, o.x, o.y)), 999);

    if (nearestOppDist < 4.6 || (Math.random() < 0.03 && distGoal > 22)) {
      const forwardDir = isHome ? 1 : -1;
      const target = findBestPassTarget(
        state,
        actor,
        forwardDir,
        (Math.random() - 0.5) * 0.65
      );
      if (target) {
        const isThrough = target.player.pos === 'DEL' && Math.random() < 0.35;
        executePass(state, actor, target, forwardDir, 0, isThrough);
        return;
      }
    }

    const ang = Math.atan2(goalY - actor.y, goalX - actor.x);
    const spd = baseSpeed * 0.94;
    const accel = (26 + (actor.player.stats.dri / 100) * 12) * rainAccelScale * dt;
    actor.vx += (Math.cos(ang) * spd - actor.vx) * Math.min(1, accel * 0.25);
    actor.vy += (Math.sin(ang) * spd - actor.vy) * Math.min(1, accel * 0.25);
    actor.x = clamp(actor.x + actor.vx * dt, 1.5, PITCH_W - 1.5);
    actor.y = clamp(actor.y + actor.vy * dt, 1.5, PITCH_H - 1.5);
    actor.facing = Math.atan2(actor.vy, actor.vx);
    const curSpd = Math.hypot(actor.vx, actor.vy);
    actor.animPhase += dt * curSpd * 1.4;
    actor.stamina = Math.max(12, actor.stamina - dt * (state.weather === 'lluvia' ? 3.8 : 3.2));
    return;
  }

  let targetX: number;
  let targetY: number;
  let moveSpeed = baseSpeed * 0.85;
  const isChasing = actor.id === closestChaserId;

  if (isChasing) {
    targetX = b.x + b.vx * 0.14;
    targetY = b.y + b.vy * 0.14;
    moveSpeed = baseSpeed * 1.05;

    if (
      owner &&
      owner.team !== actor.team &&
      dist(actor.x, actor.y, owner.x, owner.y) < 3.4 &&
      actor.slideCooldown <= 0 &&
      Math.random() < 0.042 * diffScale
    ) {
      actor.slideTimer = 0.34;
      actor.slideCooldown = 1.6;
      const ang = Math.atan2(b.y - actor.y, b.x - actor.x);
      actor.vx = Math.cos(ang) * 14.5;
      actor.vy = Math.sin(ang) * 14.5;
      actor.facing = ang;
      triggerActorAnimation(actor.anim, 'def_slide_tackle', 0.38, {
        force: true,
        nextAction: 'def_recover',
        nextDuration: 0.36,
      });
      state.skidMarks.push({
        x1: actor.x,
        y1: actor.y,
        x2: clamp(actor.x + Math.cos(ang) * 3.4, 1, PITCH_W - 1),
        y2: clamp(actor.y + Math.sin(ang) * 3.4, 1, PITCH_H - 1),
        life: 4.5,
      });
      futbolAudio.playTackle();
      return;
    }
  } else {
    const tPos = getDynamicTargetPos(state, actor, possessingTeam);
    targetX = tPos.x;
    targetY = tPos.y;
  }

  const dx = targetX - actor.x;
  const dy = targetY - actor.y;
  const d = Math.hypot(dx, dy);

  if (d > 0.35) {
    const desiredSpd = Math.min(moveSpeed, d * 4.5);
    const blend = Math.min(1, dt * (7.5 + (actor.player.stats.dri / 100) * 3.5) * rainAccelScale);
    actor.vx += ((dx / d) * desiredSpd - actor.vx) * blend;
    actor.vy += ((dy / d) * desiredSpd - actor.vy) * blend;
    actor.x = clamp(actor.x + actor.vx * dt, 1.2, PITCH_W - 1.2);
    actor.y = clamp(actor.y + actor.vy * dt, 1.2, PITCH_H - 1.2);
    const curSpd = Math.hypot(actor.vx, actor.vy);
    if (curSpd > 0.5) actor.facing = Math.atan2(actor.vy, actor.vx);
    actor.animPhase += dt * curSpd * 1.35;
    if (isChasing) {
      actor.stamina = Math.max(12, actor.stamina - dt * (state.weather === 'lluvia' ? 4.4 : 3.8));
    } else {
      actor.stamina = Math.min(100, actor.stamina + dt * 2.2);
    }
  } else {
    const decel = Math.pow(state.weather === 'lluvia' ? 0.88 : 0.82, dt * 60);
    actor.vx *= decel;
    actor.vy *= decel;
    actor.facing = Math.atan2(b.y - actor.y, b.x - actor.x);
    actor.stamina = Math.min(100, actor.stamina + dt * 4.0);
  }
}

function executeSetPieceKick(
  state: MatchRuntimeState,
  sp: SetPieceMeta,
  input: MatchInput,
  mode: 'pass' | 'shoot'
): void {
  const taker = state.actors.find((a) => a.id === sp.takerId);
  if (!taker) {
    state.setPiece = null;
    state.phase = 'playing';
    return;
  }

  const isHome = sp.team === 'home';
  const forwardDir = isHome ? 1 : -1;

  if (sp.kind === 'penalty') {
    const aimOffset =
      isHome && !state.coachAutoMode
        ? clamp(state.cameraAimX, -0.96, 0.96)
        : (Math.random() - 0.5) * 1.78;
    const pwr = isHome && !state.coachAutoMode ? Math.max(0.66, state.shootCharge || 0.82) : 0.85;
    state.shootCharge = 0;
    executeShot(state, taker, pwr, aimOffset, true, 'penalty', state.cameraAimY);

    // Goalkeeper reaction: AI guesses intelligently for away GK, or applies user dive choice for home GK
    const oppTeam: TeamSide = isHome ? 'away' : 'home';
    const defGk = getActiveActors(state, oppTeam).find((a) => a.isGk);
    if (defGk) {
      if (oppTeam === 'away' || state.coachAutoMode) {
        const diffAccuracy =
          state.difficulty === 'leyenda'
            ? 0.7
            : state.difficulty === 'profesional'
            ? 0.52
            : 0.34;
        const gkStatBonus = (defGk.player.stats.def - 75) * 0.004;
        const guessRight = Math.random() < clamp(diffAccuracy + gkStatBonus, 0.25, 0.84);
        const shotSign = Math.abs(aimOffset) < 0.22 ? 0 : Math.sign(aimOffset);
        if (guessRight) {
          defGk.diveDir = shotSign;
        } else {
          defGk.diveDir = shotSign === 0 ? (Math.random() < 0.5 ? -1 : 1) : -shotSign;
        }
        defGk.diveTimer = 0.52;
      } else {
        // Home user controls GK in 'goalkeeper' mode (looking +x, so rightY = +1)
        const manualChoice =
          state.gkDiveChoice !== null
            ? state.gkDiveChoice
            : Math.abs(input.moveX) > 0.12
            ? Math.sign(input.moveX)
            : 0;
        defGk.diveDir = manualChoice;
        defGk.diveTimer = manualChoice === 0 ? 0.48 : 0.55;
      }
      if (defGk.diveDir !== 0) {
        const isHighPen = state.cameraAimY > 0.32;
        const isLowPen = state.cameraAimY < -0.22;
        const penDiveAction: AnimActionId = isHighPen
          ? defGk.diveDir < 0
            ? 'gk_dive_high_left'
            : 'gk_dive_high_right'
          : isLowPen
          ? defGk.diveDir < 0
            ? 'gk_dive_low_left'
            : 'gk_dive_low_right'
          : defGk.diveDir < 0
          ? 'gk_dive_left'
          : 'gk_dive_right';
        triggerActorAnimation(defGk.anim, penDiveAction, defGk.diveTimer + 0.14, { force: true });
      } else {
        triggerActorAnimation(defGk.anim, 'gk_close_save', 0.44, { force: true });
      }
    }

    state.setPiece = null;
    state.phase = 'playing';
    state.cameraHoldTimer = 1.65;
    futbolAudio.playWhistle('kickoff');
    return;
  }

  if (sp.kind === 'free_kick_direct' && mode === 'shoot') {
    const aimOffset =
      isHome && !state.coachAutoMode ? clamp(state.cameraAimX, -0.94, 0.94) : (Math.random() < 0.5 ? -0.75 : 0.75);
    const pwr = isHome && !state.coachAutoMode ? Math.max(0.62, state.shootCharge || 0.85) : 0.86;
    state.shootCharge = 0;
    state.passTargetId = null;
    executeShot(state, taker, pwr, aimOffset, false, 'free_kick_direct', state.cameraAimY);
    state.setPiece = null;
    state.phase = 'playing';
    state.cameraHoldTimer = 1.75;
    futbolAudio.playWhistle('kickoff');
    return;
  }

  if (sp.kind === 'corner') {
    const lofted = mode === 'shoot';
    const boxTarget =
      getActiveActors(state, sp.team)
        .filter((a) => a.id !== taker.id && !a.isGk)
        .sort(
          (a, b) =>
            dist(a.x, a.y, isHome ? PITCH_W - PENALTY_SPOT_DIST : PENALTY_SPOT_DIST, PITCH_H * 0.5) -
            dist(b.x, b.y, isHome ? PITCH_W - PENALTY_SPOT_DIST : PENALTY_SPOT_DIST, PITCH_H * 0.5)
        )[0] ?? null;
    executePass(state, taker, boxTarget, forwardDir, 0, false, 'corner', lofted);
    state.setPiece = null;
    state.phase = 'playing';
    state.passTargetId = null;
    returnToPlayCamera(state);
    futbolAudio.playWhistle('kickoff');
    return;
  }

  if (sp.kind === 'goal_kick') {
    const kickAimY = state.cameraMode === 'pro_3d' ? input.moveX : input.moveY;
    const target = findBestPassTarget(state, taker, forwardDir, kickAimY);
    executePass(state, taker, target, forwardDir, kickAimY * 0.4, mode === 'shoot', 'goal_kick', mode === 'shoot');
    state.setPiece = null;
    state.phase = 'playing';
    state.passTargetId = null;
    returnToPlayCamera(state);
    return;
  }

  if (sp.kind === 'throw_in') {
    const rawInX = state.cameraMode === 'pro_3d' ? -input.moveY : input.moveX;
    const rawInY = state.cameraMode === 'pro_3d' ? input.moveX : input.moveY;
    const aimX = isHome && !state.coachAutoMode && Math.hypot(rawInX, rawInY) > 0.2 ? rawInX : forwardDir;
    const aimY = isHome && !state.coachAutoMode && Math.hypot(rawInX, rawInY) > 0.2 ? rawInY : sp.y < PITCH_H * 0.5 ? 0.8 : -0.8;
    const target = findBestPassTarget(state, taker, aimX, aimY);
    executePass(state, taker, target, aimX, aimY, false, 'throw_in', false);
    state.setPiece = null;
    state.phase = 'playing';
    state.passTargetId = null;
    returnToPlayCamera(state);
    return;
  }

  // free_kick_indirect or tactical pass from free_kick_direct
  const origin: PlayOrigin =
    sp.kind === 'free_kick_indirect' ? 'free_kick_indirect' : 'free_kick_direct';
  const target =
    (state.passTargetId
      ? getActiveActors(state, sp.team).find(
          (a) => a.id === state.passTargetId && a.id !== taker.id
        ) ?? null
      : null) ?? findFreeKickPassTarget(state, sp, taker);

  const atkGoalX = isHome ? PITCH_W : 0;
  const basis = futbolCameraSystem.computeGoalFocusBasis(
    sp.x,
    sp.y,
    atkGoalX,
    state.cameraLateral
  );
  const passAimX = basis.fwdX + basis.rightX * state.cameraAimX;
  const passAimY = basis.fwdY + basis.rightY * state.cameraAimX;
  const passDist = target ? dist(sp.x, sp.y, target.x, target.y) : 14;
  const wallActors = getActiveActors(state, isHome ? 'away' : 'home').filter((o) =>
    sp.wallIds.includes(o.id)
  );
  const loftedPass =
    passDist > 21 ||
    (isHome && !state.coachAutoMode && state.cameraAimY > 0.55 && passDist > 13) ||
    (target !== null && isSegmentNearWall(sp.x, sp.y, target.x, target.y, wallActors));

  state.shootCharge = 0;
  executePass(state, taker, target, passAimX, passAimY, passDist > 18, origin, loftedPass);
  if (Math.abs(state.cameraCurve) > 0.08) {
    state.ball.spin = state.cameraCurve * 6.5;
  }
  if (target) {
    const takerFirst = taker.player.name.split(' ')[0];
    const recvFirst = target.player.name.split(' ')[0];
    pushCommentary(
      state,
      passDist <= 14
        ? `¡Jugada ensayada! ${takerFirst} toca en corto para ${recvFirst}.`
        : `¡Tiro libre en pase! ${takerFirst} busca a ${recvFirst} al espacio.`,
      'info'
    );
  }
  state.passTargetId = null;
  state.setPiece = null;
  state.phase = 'playing';
  state.cameraHoldTimer = 0.25;
  futbolAudio.playWhistle('kickoff');
}

function initPenaltyShootout(state: MatchRuntimeState): void {
  state.period = 5;
  state.phase = 'penalty_shootout';
  const homeShooters = getActiveActors(state, 'home').sort((a, b) => b.player.stats.sho - a.player.stats.sho);
  const awayGk = getActiveActors(state, 'away').find((a) => a.isGk) ?? getActiveActors(state, 'away')[0];
  const shooter = homeShooters[0] ?? getActiveActors(state, 'home')[0];

  state.shootout = {
    turnTeam: 'home',
    round: 1,
    homeKicks: [],
    awayKicks: [],
    homeScore: 0,
    awayScore: 0,
    kickPhase: 'aim',
    phaseTimer: 7.0,
    shooterId: shooter.id,
    shooterName: shooter.player.name,
    gkId: awayGk.id,
    gkName: awayGk.player.name,
    suddenDeath: false,
    winner: null,
    lastOutcomeText: '',
  };

  prepareShootoutKickPositions(state, shooter, awayGk);
  state.eventCalloutText = 'TANDA DE PENALTIS';
  state.eventCalloutTimer = 2.0;
  pushCommentary(state, '¡Nos vamos a la Tanda de Penaltis para decidir al campeón!', 'info');
  futbolAudio.playWhistle('kickoff');
}

function prepareShootoutKickPositions(
  state: MatchRuntimeState,
  shooter: PitchActor,
  gk: PitchActor
): void {
  // Always use right goal (x = PITCH_W) with behind-the-kicker Penalty Kick Camera
  getActiveActors(state).forEach((a) => {
    if (a.id === shooter.id) {
      a.x = PITCH_W - (PENALTY_SPOT_DIST + 2.4);
      a.y = PITCH_H * 0.5;
      a.facing = 0;
    } else if (a.id === gk.id) {
      a.x = PITCH_W - 0.55;
      a.y = PITCH_H * 0.5;
      a.facing = Math.PI;
    } else {
      a.x = PITCH_W * 0.5 - 3 + (a.slotIndex % 4) * 1.5;
      a.y = PITCH_H * 0.5 - 12 + ((a.slotIndex * 3) % 24);
      a.facing = 0;
    }
    a.vx = 0;
    a.vy = 0;
    a.diveTimer = 0;
    a.kickTimer = 0;
    a.hasBall = false;
  });

  state.ball.x = PITCH_W - PENALTY_SPOT_DIST;
  state.ball.y = PITCH_H * 0.5;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.spin = 0;
  state.ball.ownerId = null;
  state.ball.trail = [];
  state.cameraX = PITCH_W - 14;
  state.cameraY = PITCH_H * 0.5;
  if (state.shootout?.turnTeam === 'away' && !state.coachAutoMode) {
    futbolCameraSystem.transitionToGoalkeeper(state, {
      gkX: gk.x,
      spotX: state.ball.x,
    });
  } else {
    futbolCameraSystem.transitionToBehindBall(state, {
      mode: 'penalty',
      spotX: state.ball.x,
      spotY: state.ball.y,
      goalX: PITCH_W,
      preferredFoot: shooter.player.preferredFoot,
    });
  }
}

function advanceShootoutTurn(state: MatchRuntimeState): void {
  const so = state.shootout;
  if (!so) return;

  // Check mathematically clinched winner in best-of-5 or sudden death
  const hk = so.homeKicks.length;
  const ak = so.awayKicks.length;
  if (!so.suddenDeath) {
    const homeRemaining = 5 - hk;
    const awayRemaining = 5 - ak;
    if (so.homeScore > so.awayScore + awayRemaining) {
      so.winner = 'home';
    } else if (so.awayScore > so.homeScore + homeRemaining) {
      so.winner = 'away';
    } else if (hk === 5 && ak === 5) {
      if (so.homeScore !== so.awayScore) {
        so.winner = so.homeScore > so.awayScore ? 'home' : 'away';
      } else {
        so.suddenDeath = true;
      }
    }
  } else if (hk === ak && so.homeScore !== so.awayScore) {
    so.winner = so.homeScore > so.awayScore ? 'home' : 'away';
  }

  if (so.winner) {
    refreshLivePlayerRatings(state);
    const winClub = so.winner === 'home' ? state.homeClub : state.awayClub;
    state.eventCalloutText = `¡CAMPEÓN EN PENALTIS: ${winClub.shortName}!`;
    state.eventCalloutTimer = 3.0;
    enterFulltimePhase(state);
    futbolAudio.playGoalCheer();
    pushCommentary(
      state,
      `¡${winClub.name} gana la tanda de penaltis (${so.homeScore}-${so.awayScore})!`,
      'goal'
    );
    return;
  }

  if (so.turnTeam === 'home') {
    so.turnTeam = 'away';
  } else {
    so.turnTeam = 'home';
    so.round += 1;
  }

  const kickingList = getActiveActors(state, so.turnTeam).sort(
    (a, b) => b.player.stats.sho - a.player.stats.sho
  );
  const kickIdx = (so.round - 1) % kickingList.length;
  const nextShooter = kickingList[kickIdx] ?? kickingList[0];
  const oppTeam: TeamSide = so.turnTeam === 'home' ? 'away' : 'home';
  const nextGk =
    getActiveActors(state, oppTeam).find((a) => a.isGk) ?? getActiveActors(state, oppTeam)[0];

  so.shooterId = nextShooter.id;
  so.shooterName = nextShooter.player.name;
  so.gkId = nextGk.id;
  so.gkName = nextGk.player.name;
  so.kickPhase = 'aim';
  so.phaseTimer =
    so.turnTeam === 'home' && !state.coachAutoMode
      ? 6.5
      : !state.coachAutoMode
      ? 2.4
      : 1.45;
  so.lastOutcomeText = '';
  prepareShootoutKickPositions(state, nextShooter, nextGk);
}

function stepPenaltyShootout(
  state: MatchRuntimeState,
  input: MatchInput,
  dt: number
): void {
  const so = state.shootout;
  if (!so) return;

  const shooter = state.actors.find((a) => a.id === so.shooterId);
  const gk = state.actors.find((a) => a.id === so.gkId);
  const b = state.ball;
  if (!shooter || !gk) return;

  if (so.kickPhase === 'aim') {
    so.phaseTimer -= dt;
    state.cameraZoom = Math.min(1, state.cameraZoom + dt * 0.34);

    if (so.turnTeam === 'away' && !state.coachAutoMode) {
      // Goalkeeper POV on right goal (looking -x, so rightY = -1): pressing Right (+moveX) decreases y (screen-right)
      const horiz = Math.abs(input.moveX) > 0.1 ? input.moveX : 0;
      if (Math.abs(horiz) > 0.12) {
        gk.y = clamp(gk.y - horiz * 5.8 * dt, GOAL_Y_MIN + 0.5, GOAL_Y_MAX - 0.5);
      }
      if (input.diveInput !== undefined && input.diveInput !== null) {
        state.gkDiveChoice = input.diveInput;
      }
    } else if (so.turnTeam === 'home' && !state.coachAutoMode) {
      state.cameraAimX = clamp(state.cameraAimX + input.moveX * 1.45 * dt, -0.96, 0.96);
      state.cameraAimY = clamp(state.cameraAimY - input.moveY * 1.35 * dt, -0.75, 1.0);
      if (input.curveInput) {
        state.cameraCurve = clamp(state.cameraCurve + input.curveInput * 1.65 * dt, -1, 1);
      }
      if (input.cameraLateralInput) {
        futbolCameraSystem.shiftLateralOffset(state, input.cameraLateralInput * 2.8 * dt);
      }
    }

    const humanShootNow =
      so.turnTeam === 'home' &&
      !state.coachAutoMode &&
      (input.shootReleased || input.passPressed);
    if (so.turnTeam === 'home' && !state.coachAutoMode && input.shootHeld) {
      state.shootCharge = Math.min(1, state.shootCharge + dt * 1.9);
    }

    if (humanShootNow || so.phaseTimer <= 0) {
      const aimX =
        so.turnTeam === 'home' && !state.coachAutoMode
          ? clamp(state.cameraAimX, -0.96, 0.96)
          : (Math.random() - 0.5) * 1.82;
      const aimHeight =
        so.turnTeam === 'home' && !state.coachAutoMode
          ? clamp((state.cameraAimY + 0.75) / 1.75, 0.08, 1.0)
          : 0.25 + Math.random() * 0.55;
      const pwr =
        so.turnTeam === 'home' && !state.coachAutoMode
          ? Math.max(0.66, state.shootCharge || 0.82)
          : 0.85;
      state.shootCharge = 0;

      const shoAcc = shooter.player.stats.sho / 100;
      const halfGoalW = (GOAL_Y_MAX - GOAL_Y_MIN) * 0.5;
      const targetY = clamp(
        PITCH_H * 0.5 + aimX * (halfGoalW - 0.1) + (1 - shoAcc) * 0.95 * (Math.random() - 0.5),
        GOAL_Y_MIN - 0.55,
        GOAL_Y_MAX + 0.55
      );
      const dx = PITCH_W + 0.5 - b.x;
      const dy = targetY - b.y;
      const d = Math.hypot(dx, dy) || 1;
      const spd = 34 + pwr * 15;
      b.vx = (dx / d) * spd;
      b.vy = (dy / d) * spd;
      b.vz = 1.1 + aimHeight * (2.6 + pwr * 2.1);
      b.spin =
        so.turnTeam === 'home' && !state.coachAutoMode
          ? state.cameraCurve * 9.5
          : (Math.random() - 0.5) * 4.5;
      shooter.kickTimer = 0.34;
      triggerActorAnimation(
        shooter.anim,
        pwr > 0.8 ? 'shot_power' : 'shot_placed',
        0.54,
        { foot: shooter.player.preferredFoot === 'Izq' ? 'left' : 'right', force: true }
      );

      // GK Dive choice: on right goal, rightY = -1 in goalkeeper view (or +1 in penalty view)
      if (so.turnTeam === 'away' && !state.coachAutoMode) {
        // Goalkeeper POV looks toward -x (rightY = -1): screen-right (+1) corresponds to -y (-1)
        const screenDive =
          state.gkDiveChoice !== null
            ? state.gkDiveChoice
            : Math.abs(input.moveX) > 0.12
            ? Math.sign(input.moveX)
            : 0;
        gk.diveDir = -screenDive;
        gk.diveTimer = screenDive === 0 ? 0.18 : 0.52;
      } else {
        // AI GK difficulty-aware prediction
        const diffAcc =
          state.difficulty === 'leyenda'
            ? 0.68
            : state.difficulty === 'profesional'
            ? 0.5
            : 0.32;
        const gkBonus = (gk.player.stats.def - 75) * 0.004;
        const shotSign = Math.abs(aimX) < 0.22 ? 0 : Math.sign(aimX);
        if (Math.random() < clamp(diffAcc + gkBonus, 0.24, 0.82)) {
          gk.diveDir = shotSign;
        } else {
          gk.diveDir = shotSign === 0 ? (Math.random() < 0.5 ? -1 : 1) : -shotSign;
        }
        gk.diveTimer = gk.diveDir === 0 ? 0.18 : 0.52;
      }
      if (gk.diveDir !== 0) {
        const soDiveAction: AnimActionId =
          aimHeight > 0.78
            ? 'gk_dive_up'
            : aimHeight > 0.42
            ? gk.diveDir < 0
              ? 'gk_dive_high_left'
              : 'gk_dive_high_right'
            : aimHeight < 0.22
            ? gk.diveDir < 0
              ? 'gk_dive_low_left'
              : 'gk_dive_low_right'
            : gk.diveDir < 0
            ? 'gk_dive_left'
            : 'gk_dive_right';
        triggerActorAnimation(gk.anim, soDiveAction, gk.diveTimer + 0.14, { force: true });
      } else {
        triggerActorAnimation(gk.anim, 'gk_close_save', 0.38, { force: true });
      }
      so.kickPhase = 'flight';
      so.phaseTimer = 1.65;
      futbolAudio.playKick(0.9);
    }
    return;
  }

  if (so.kickPhase === 'flight') {
    so.phaseTimer -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z = Math.max(0, b.z + b.vz * dt);
    b.vz -= 12 * dt;

    if (Math.abs(b.spin) > 0.05) {
      const spd = Math.hypot(b.vx, b.vy);
      if (spd > 5) {
        const perpX = -b.vy / spd;
        const perpY = b.vx / spd;
        b.vx += perpX * b.spin * dt * 2.4;
        b.vy += perpY * b.spin * dt * 2.4;
      }
      b.spin *= 0.96;
    }

    if (gk.diveTimer > 0) {
      gk.diveTimer -= dt;
      gk.y = clamp(gk.y + gk.diveDir * 8.2 * dt, GOAL_Y_MIN - 0.5, GOAL_Y_MAX + 0.5);
    }

    // Check GK save near line
    if (b.x >= PITCH_W - 1.4 && b.x <= PITCH_W + 0.1 && Math.abs(b.y - gk.y) < 1.35 && b.z <= 2.3) {
      b.vx = -8;
      b.vy *= 0.4;
      so.kickPhase = 'result';
      so.phaseTimer = 1.35;
      so.lastOutcomeText = `¡PARADA DE ${gk.player.name.split(' ')[0].toUpperCase()}!`;
      if (so.turnTeam === 'home') so.homeKicks.push('miss');
      else so.awayKicks.push('miss');
      state.eventCalloutText = so.lastOutcomeText;
      state.eventCalloutTimer = 1.3;
      futbolAudio.playWhistle('foul');
      return;
    }

    // Check goal or wide/post
    if (b.x > PITCH_W + 0.25) {
      const scored = b.y >= GOAL_Y_MIN && b.y <= GOAL_Y_MAX && b.z <= GOAL_HEIGHT;
      so.kickPhase = 'result';
      so.phaseTimer = 1.35;
      if (scored) {
        state.netRippleRight = 1.0;
        if (so.turnTeam === 'home') {
          so.homeKicks.push('goal');
          so.homeScore += 1;
        } else {
          so.awayKicks.push('goal');
          so.awayScore += 1;
        }
        so.lastOutcomeText = `⚽ ¡GOL DE ${shooter.player.name.split(' ')[0].toUpperCase()}!`;
        futbolAudio.playGoalCheer();
      } else {
        if (so.turnTeam === 'home') so.homeKicks.push('miss');
        else so.awayKicks.push('miss');
        so.lastOutcomeText = '¡FUERA! REMATE DESVIADO';
        futbolAudio.playPostHit();
      }
      state.eventCalloutText = so.lastOutcomeText;
      state.eventCalloutTimer = 1.3;
      return;
    }

    if (so.phaseTimer <= 0) {
      so.kickPhase = 'result';
      so.phaseTimer = 1.1;
      if (so.turnTeam === 'home') so.homeKicks.push('miss');
      else so.awayKicks.push('miss');
      so.lastOutcomeText = '¡FALLADO!';
    }
    return;
  }

  if (so.kickPhase === 'result') {
    so.phaseTimer -= dt;
    b.vx *= 0.88;
    b.vy *= 0.88;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (so.phaseTimer <= 0) {
      advanceShootoutTurn(state);
    }
  }
}

// Reusable zero-allocation animation context updated per actor each frame
const SHARED_ANIM_CTX: AnimContextInfo = {
  ballX: 0,
  ballY: 0,
  ballZ: 0,
  ballVx: 0,
  ballVy: 0,
  ballOwnerId: null,
  ballLastTouchTeam: null,
  actorTeam: 'home',
  isCelebrating: false,
  isPassTarget: false,
  nearestOppDist: 99,
  nearestOppAngle: 0,
  ballIncomingToActor: false,
  shotIncomingToGk: false,
  isSetPieceWall: false,
  setPieceKind: null,
  isSetPieceTaker: false,
  isPenaltyGk: false,
};

function updateAllActorAnimations(state: MatchRuntimeState, dt: number): void {
  const b = state.ball;
  const ballSpd = Math.hypot(b.vx, b.vy);
  const lastGoalTeam =
    state.phase === 'goal_celebration' && state.goals.length > 0
      ? state.goals[state.goals.length - 1].team
      : null;
  const sp = state.phase === 'set_piece' ? state.setPiece : null;
  const wallIds = sp?.wallIds ?? null;
  const so = state.phase === 'penalty_shootout' ? state.shootout : null;

  for (let i = 0; i < state.actors.length; i++) {
    const actor = state.actors[i];
    if (actor.sentOff) continue;

    let nearestOppDist = 99;
    let nearestOppAngle = actor.facing;
    for (let j = 0; j < state.actors.length; j++) {
      const opp = state.actors[j];
      if (opp.sentOff || opp.team === actor.team) continue;
      const d = Math.hypot(opp.x - actor.x, opp.y - actor.y);
      if (d < nearestOppDist) {
        nearestOppDist = d;
        nearestOppAngle = Math.atan2(opp.y - actor.y, opp.x - actor.x);
      }
    }

    let ballIncoming = false;
    if (b.ownerId === null && ballSpd > 3.5) {
      const dx = actor.x - b.x;
      const dy = actor.y - b.y;
      const dBall = Math.hypot(dx, dy);
      if (dBall > 1.2 && dBall < 24) {
        const dot = (dx * b.vx + dy * b.vy) / (dBall * ballSpd);
        if (dot > 0.84) ballIncoming = true;
      }
    }

    let shotIncomingToGk = false;
    if (actor.isGk && b.ownerId === null && ballSpd > 10) {
      const towardOurGoal = actor.team === 'home' ? b.vx < -6.5 : b.vx > 6.5;
      const goalX = actor.team === 'home' ? 0 : PITCH_W;
      if (towardOurGoal && Math.abs(b.x - goalX) < 34) {
        shotIncomingToGk = true;
      }
    }

    const isSetPieceTaker =
      (sp !== null && sp.takerId === actor.id) ||
      (so !== null && so.kickPhase === 'aim' && so.shooterId === actor.id);
    const activeSpKind =
      sp !== null ? sp.kind : so !== null && so.kickPhase === 'aim' ? 'penalty' : null;
    const isPenaltyGk =
      actor.isGk &&
      ((sp !== null && sp.kind === 'penalty' && sp.team !== actor.team) ||
        (so !== null && so.kickPhase === 'aim' && so.gkId === actor.id));

    SHARED_ANIM_CTX.ballX = b.x;
    SHARED_ANIM_CTX.ballY = b.y;
    SHARED_ANIM_CTX.ballZ = b.z;
    SHARED_ANIM_CTX.ballVx = b.vx;
    SHARED_ANIM_CTX.ballVy = b.vy;
    SHARED_ANIM_CTX.ballOwnerId = b.ownerId;
    SHARED_ANIM_CTX.ballLastTouchTeam = b.lastTouchTeam;
    SHARED_ANIM_CTX.actorTeam = actor.team;
    SHARED_ANIM_CTX.isCelebrating = lastGoalTeam === actor.team;
    SHARED_ANIM_CTX.isPassTarget = state.passTargetId === actor.id;
    SHARED_ANIM_CTX.nearestOppDist = nearestOppDist;
    SHARED_ANIM_CTX.nearestOppAngle = nearestOppAngle;
    SHARED_ANIM_CTX.ballIncomingToActor = ballIncoming;
    SHARED_ANIM_CTX.shotIncomingToGk = shotIncomingToGk;
    SHARED_ANIM_CTX.isSetPieceWall = wallIds ? wallIds.includes(actor.id) : false;
    SHARED_ANIM_CTX.setPieceKind = activeSpKind;
    SHARED_ANIM_CTX.isSetPieceTaker = isSetPieceTaker;
    SHARED_ANIM_CTX.isPenaltyGk = isPenaltyGk;

    updateActorAnimation(actor, SHARED_ANIM_CTX, dt);
  }
}

export function stepMatchSimulation(
  state: MatchRuntimeState,
  input: MatchInput,
  rawDt: number
): void {
  const dt = Math.min(0.045, rawDt);

  // Smoothly interpolate active camera mode transition & pre-shot zoom via FutbolCameraSystem
  futbolCameraSystem.updateTransition(state, dt, state.phase === 'set_piece');

  state.netRippleLeft = Math.max(0, state.netRippleLeft - dt * 2.2);
  state.netRippleRight = Math.max(0, state.netRippleRight - dt * 2.2);
  state.cameraShake = Math.max(0, state.cameraShake - dt * 2.5);
  state.crowdExcitement = Math.max(0.28, state.crowdExcitement - dt * 0.18);
  if (state.referee.cardTimer > 0) state.referee.cardTimer = Math.max(0, state.referee.cardTimer - dt);
  if (state.referee.gestureTimer > 0) {
    state.referee.gestureTimer = Math.max(0, state.referee.gestureTimer - dt);
    if (state.referee.gestureTimer === 0) state.referee.gesture = 'idle';
  }
  if (state.assistantFlagTimer > 0) state.assistantFlagTimer = Math.max(0, state.assistantFlagTimer - dt);
  if (state.offsideFlash) {
    state.offsideFlash.timer -= dt;
    if (state.offsideFlash.timer <= 0) state.offsideFlash = null;
  }
  if (state.eventCalloutTimer > 0) {
    state.eventCalloutTimer = Math.max(0, state.eventCalloutTimer - dt);
    if (state.eventCalloutTimer === 0) state.eventCalloutText = '';
  }
  if (state.injuryCooldown > 0) {
    state.injuryCooldown = Math.max(0, state.injuryCooldown - dt);
  }
  if (state.medicalAlert && !state.pendingForcedSub) {
    state.medicalAlert.timer -= dt;
    if (state.medicalAlert.timer <= 0) state.medicalAlert = null;
  }
  for (const a of state.actors) {
    if (a.injuryDownTimer > 0) {
      a.injuryDownTimer = Math.max(0, a.injuryDownTimer - dt);
    }
  }

  for (let i = state.skidMarks.length - 1; i >= 0; i--) {
    const sk = state.skidMarks[i];
    sk.life -= dt;
    if (sk.life <= 0) {
      swapRemove(state.skidMarks, i);
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      swapRemove(state.particles, i);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z = Math.max(0, p.z + p.vz * dt);
    p.vz -= 9.8 * dt;
  }

  for (let i = state.impactRipples.length - 1; i >= 0; i--) {
    const r = state.impactRipples[i];
    r.life -= dt;
    if (r.life <= 0) {
      swapRemove(state.impactRipples, i);
      continue;
    }
    const progress = 1 - Math.max(0, r.life / r.maxLife);
    r.radius = 0.25 + (r.maxRadius - 0.25) * progress;
  }

  // Step active match-event cinematic (also runs during fulltime & injury forced-sub waits!)
  if (state.cinematic) {
    if (
      (input.passPressed || input.shootReleased) &&
      state.cinematic.type !== 'goal' &&
      state.cinematic.elapsed >= state.cinematic.skippableAfter
    ) {
      skipMatchCinematic(state);
    } else {
      const blocksSim = stepMatchCinematic(state, dt);
      if (blocksSim || state.phase === 'fulltime') {
        updateAllActorAnimations(state, dt);
        return;
      }
    }
  }

  if (
    state.phase === 'fulltime' ||
    state.phase === 'halftime' ||
    state.phase === 'extratime_break' ||
    state.pendingForcedSub !== null
  ) {
    return;
  }

  // On-demand Instant Replay playback ("Repetición")
  if (state.manualReplayActive && state.replayActive && state.replayBuffer.length > 0) {
    state.replayFrameIdx = Math.min(
      state.replayBuffer.length - 1,
      state.replayFrameIdx + dt * 20
    );
    if (
      state.replayFrameIdx >= state.replayBuffer.length - 1 ||
      input.passPressed ||
      input.shootReleased
    ) {
      state.manualReplayActive = false;
      state.replayActive = false;
      returnToPlayCamera(state);
    }
    return;
  }

  if (state.phase === 'penalty_shootout') {
    stepPenaltyShootout(state, input, dt);
    updateAllActorAnimations(state, dt);
    return;
  }

  if (state.phase === 'kickoff') {
    state.phaseTimer -= dt;
    updateAllActorAnimations(state, dt);
    if (state.phaseTimer <= 0) {
      state.phase = 'playing';
      state.referee.gesture = 'whistle';
      state.referee.gestureTimer = 1.25;
      futbolAudio.playWhistle('kickoff');
    }
    return;
  }

  if (state.phase === 'goal_celebration') {
    state.phaseTimer -= dt;
    const b = state.ball;
    b.x += b.vx * dt * 0.55;
    b.y += b.vy * dt * 0.55;
    b.z = Math.max(0, b.z + b.vz * dt);
    if (b.z > 0) b.vz -= 15.5 * dt;
    else if (Math.abs(b.vz) > 1.2) b.vz = -b.vz * 0.35;
    else b.vz = 0;
    b.vx *= 0.86;
    b.vy *= 0.86;
    // Keep scored ball realistically cushioned inside the goal net box
    if (b.x > PITCH_W) {
      if (b.x > PITCH_W + 2.35) {
        b.x = PITCH_W + 2.35;
        b.vx = -Math.abs(b.vx) * 0.25;
      }
      b.y = clamp(b.y, GOAL_Y_MIN + 0.35, GOAL_Y_MAX - 0.35);
    } else if (b.x < 0) {
      if (b.x < -2.35) {
        b.x = -2.35;
        b.vx = Math.abs(b.vx) * 0.25;
      }
      b.y = clamp(b.y, GOAL_Y_MIN + 0.35, GOAL_Y_MAX - 0.35);
    }

    // Dynamic living goal celebration movement (scorer knee-slides / sprints; teammates converge to embrace!)
    const lastGoal = state.goals[state.goals.length - 1];
    if (lastGoal) {
      const scorerActor = state.actors.find(
        (a) => a.team === lastGoal.team && a.player.id === lastGoal.scorerId && !a.sentOff
      );
      if (scorerActor) {
        const slideAct = scorerActor.anim.action === 'celeb_knee_slide';
        const runAct = scorerActor.anim.action === 'celeb_run';
        if (slideAct || runAct) {
          const celebSpd = slideAct ? Math.max(0.4, state.phaseTimer * 1.4) : 4.2;
          scorerActor.vx = Math.cos(scorerActor.facing) * celebSpd;
          scorerActor.vy = Math.sin(scorerActor.facing) * celebSpd;
          scorerActor.x = clamp(scorerActor.x + scorerActor.vx * dt, 3, PITCH_W - 3);
          scorerActor.y = clamp(scorerActor.y + scorerActor.vy * dt, 3, PITCH_H - 3);
          scorerActor.animPhase += dt * (slideAct ? 0 : 9.5);
          if (slideAct && Math.random() < 0.32) {
            spawnParticles(state, scorerActor.x, scorerActor.y, 2, '#4ade80', 1.8);
          }
        }
        // Nearest 3 teammates jog toward the scorer to form an authentic group embrace!
        for (const mate of state.actors) {
          if (mate.sentOff || mate.team !== lastGoal.team || mate.id === scorerActor.id || mate.isGk) continue;
          const mdx = scorerActor.x - mate.x;
          const mdy = scorerActor.y - mate.y;
          const md = Math.hypot(mdx, mdy);
          if (md > 1.8 && md < 22) {
            const jogSpd = 3.8;
            mate.vx = (mdx / md) * jogSpd;
            mate.vy = (mdy / md) * jogSpd;
            mate.x = clamp(mate.x + mate.vx * dt, 3, PITCH_W - 3);
            mate.y = clamp(mate.y + mate.vy * dt, 3, PITCH_H - 3);
            mate.facing = Math.atan2(mdy, mdx);
            mate.animPhase += dt * 7.8;
          } else if (md <= 1.8 && mate.anim.action !== 'celeb_embrace') {
            mate.vx = 0;
            mate.vy = 0;
            triggerActorAnimation(mate.anim, 'celeb_embrace', 1.4, { force: true });
          }
        }
      }
    }

    // Trigger smooth cinematic replay camera midway through goal celebration
    if (
      !state.replayActive &&
      state.phaseTimer <= 1.95 &&
      state.phaseTimer > 0.45 &&
      state.replayBuffer.length >= 6
    ) {
      state.replayActive = true;
      state.replayFrameIdx = 0;
      futbolCameraSystem.transitionToReplay(state, state.replayGoalX);
    }

    if (state.replayActive && state.replayBuffer.length > 0) {
      state.replayFrameIdx = Math.min(
        state.replayBuffer.length - 1,
        state.replayFrameIdx + dt * 24
      );
      if (state.phaseTimer <= 0.35 || input.passPressed || input.shootReleased) {
        state.replayActive = false;
        returnToPlayCamera(state);
        if (input.passPressed || input.shootReleased) {
          state.phaseTimer = Math.min(state.phaseTimer, 0.25);
        }
      }
    }

    if (state.phaseTimer <= 0) {
      if (state.freeKickChallenge) {
        const fk = state.freeKickChallenge;
        fk.goalsScored = state.homeScore;
        fk.attemptsTaken += 1;
        state.goalBannerText = '';
        state.cinematic = null;
        if (fk.attemptsTaken >= fk.attemptsTotal) {
          refreshLivePlayerRatings(state);
          enterFulltimePhase(state);
        } else {
          setupFreeKickChallengeSpot(state, fk.attemptsTaken);
        }
        return;
      }
      const kickoffSide: TeamSide =
        state.goals[state.goals.length - 1]?.team === 'home' ? 'away' : 'home';
      state.cinematic = null;
      resetPositionsForKickoff(state, kickoffSide);
      state.phase = 'kickoff';
      state.phaseTimer = 0.55;
      state.goalBannerText = '';
    }
    updateAllActorAnimations(state, dt);
    return;
  }

  if (state.phase === 'set_piece' && state.setPiece) {
    const sp = state.setPiece;
    sp.timer += dt;

    const isFreeKick =
      sp.kind === 'free_kick_direct' || sp.kind === 'free_kick_indirect';
    if (isFreeKick) {
      stepFreeKickSupportAI(state, sp, dt);
    }

    // Allow human GK positioning & dive selection in Goalkeeper Camera on rival penalty
    if (sp.kind === 'penalty' && sp.team === 'away' && !state.coachAutoMode) {
      const homeGk = getActiveActors(state, 'home').find((a) => a.isGk);
      const horiz = Math.abs(input.moveX) > 0.12 ? input.moveX : 0;
      if (homeGk && Math.abs(horiz) > 0.12) {
        homeGk.y = clamp(homeGk.y + horiz * 5.6 * dt, GOAL_Y_MIN + 0.5, GOAL_Y_MAX - 0.5);
      }
      if (input.diveInput !== undefined && input.diveInput !== null) {
        state.gkDiveChoice = input.diveInput;
      }
    }

    // Interactive aiming + curve + lateral camera adjustment for Behind-the-Ball cameras
    if (
      sp.team === 'home' &&
      !state.coachAutoMode &&
      (state.cameraMode === 'free_kick' || state.cameraMode === 'penalty')
    ) {
      if (Math.abs(input.moveX) > 0.32 && sp.lockedPassTargetId) {
        sp.lockedPassTargetId = null;
      }
      state.cameraAimX = clamp(state.cameraAimX + input.moveX * 1.45 * dt, -0.96, 0.96);
      state.cameraAimY = clamp(state.cameraAimY - input.moveY * 1.35 * dt, -0.75, 1.0);
      if (input.curveInput) {
        state.cameraCurve = clamp(state.cameraCurve + input.curveInput * 1.65 * dt, -1, 1);
      }
      if (input.cameraLateralInput) {
        futbolCameraSystem.shiftLateralOffset(state, input.cameraLateralInput * 2.8 * dt);
      }
    }

    // Keep open pass target live and selectable on free kicks
    if (isFreeKick && sp.team === 'home' && !state.coachAutoMode) {
      const taker = state.actors.find((a) => a.id === sp.takerId);
      if (taker) {
        if (input.tacklePressed) {
          cycleFreeKickPassTarget(state);
        } else {
          const target = findFreeKickPassTarget(state, sp, taker);
          state.passTargetId = target ? target.id : null;
        }
      }
    }

    // Smooth broadcast camera tracking target across full 2100 × 1360 pitch
    const camTargetX = clamp(sp.x, 4, PITCH_W - 4);
    const camTargetY = clamp(sp.y, 3, PITCH_H - 3);
    state.cameraX += (camTargetX - state.cameraX) * Math.min(1, dt * 6);
    state.cameraY += (camTargetY - state.cameraY) * Math.min(1, dt * 6);

    const isHumanTaker = sp.team === 'home' && !state.coachAutoMode;
    if (isHumanTaker) {
      if (input.shootHeld && sp.kind !== 'free_kick_indirect') {
        state.shootCharge = Math.min(1, state.shootCharge + dt * 1.85);
      }
      if (input.shootReleased) {
        executeSetPieceKick(
          state,
          sp,
          input,
          sp.kind === 'free_kick_indirect' ? 'pass' : 'shoot'
        );
        return;
      }
      if (input.passPressed) {
        executeSetPieceKick(state, sp, input, 'pass');
        return;
      }
      if (sp.timer >= sp.maxWait) {
        const defaultMode =
          sp.kind === 'penalty' || sp.kind === 'corner' || sp.kind === 'free_kick_direct'
            ? 'shoot'
            : 'pass';
        executeSetPieceKick(state, sp, input, defaultMode);
      }
    } else if (sp.timer >= sp.maxWait) {
      const goalDist = dist(sp.x, sp.y, sp.team === 'home' ? PITCH_W : 0, PITCH_H * 0.5);
      const aiShootFreeKick =
        sp.kind === 'free_kick_direct' &&
        (goalDist < 26 || (goalDist < 37 && Math.random() < 0.65));
      const aiMode =
        sp.kind === 'penalty' || sp.kind === 'corner' || aiShootFreeKick
          ? 'shoot'
          : 'pass';
      executeSetPieceKick(state, sp, input, aiMode);
    }
    updateAllActorAnimations(state, dt);
    return;
  }

  // Smoothly return from Free Kick / Penalty / Goalkeeper Camera to preferred play camera after shot flight
  if (
    state.cameraMode !== 'broadcast' &&
    state.cameraMode !== 'pro_3d' &&
    state.cameraMode !== 'replay' &&
    state.cameraMode !== 'cinematic'
  ) {
    if (state.cameraHoldTimer > 0) {
      state.cameraHoldTimer = Math.max(0, state.cameraHoldTimer - dt);
    }
    if (state.cameraHoldTimer <= 0) {
      returnToPlayCamera(state);
    }
  }

  // Free-kick challenge progression: once shot is taken and ball is saved/cleared/slows, move to next spot
  if (state.freeKickChallenge && state.freeKickChallenge.awaitingOutcome) {
    const fk = state.freeKickChallenge;
    fk.resetTimer += dt;
    const ballSpeed = Math.hypot(state.ball.vx, state.ball.vy);
    const ownedByAway =
      state.ball.ownerId !== null &&
      state.actors.find((a) => a.id === state.ball.ownerId)?.team === 'away';
    const outOfDanger =
      state.ball.x < PITCH_W - 44 ||
      state.ball.x > PITCH_W + 0.4 ||
      state.ball.y < 1 ||
      state.ball.y > PITCH_H - 1;
    if (
      fk.resetTimer >= 2.85 ||
      (fk.resetTimer >= 0.7 && (ownedByAway || outOfDanger || (ballSpeed < 2.2 && state.ball.z < 0.2)))
    ) {
      fk.attemptsTaken += 1;
      fk.awaitingOutcome = false;
      if (fk.attemptsTaken >= fk.attemptsTotal) {
        refreshLivePlayerRatings(state);
        enterFulltimePhase(state);
      } else {
        state.eventCalloutText = 'SIGUIENTE TIRO LIBRE';
        state.eventCalloutTimer = 1.2;
        setupFreeKickChallengeSpot(state, fk.attemptsTaken);
      }
      return;
    }
  }

  // Clock Progression with Real Stoppage Time (Regla 7)
  state.elapsedRealSec += dt;
  state.periodElapsedSec += dt;

  const scenarioStart = state.startMinuteOffset ?? 0;
  const isScenarioSecondHalf = state.period === 2 && scenarioStart >= 45 && scenarioStart < 90;
  const halfRealDur = state.durationRealSec * 0.5;
  const periodRealDur = isScenarioSecondHalf
    ? state.durationRealSec
    : state.period <= 2
    ? halfRealDur
    : halfRealDur * 0.34;
  const periodGameMins = isScenarioSecondHalf
    ? Math.max(5, 90 - scenarioStart)
    : state.period <= 2
    ? 45
    : 15;
  const baseMin = isScenarioSecondHalf
    ? scenarioStart
    : state.period === 1
    ? 0
    : state.period === 2
    ? 45
    : state.period === 3
    ? 90
    : 105;
  const targetRegulationMin = baseMin + periodGameMins;

  // Accumulate live minutes played for active players on the pitch
  const minDelta = dt * (periodGameMins / Math.max(1, periodRealDur));
  for (const act of getActiveActors(state)) {
    const ps = ensureLivePlayerStat(state, act.player, act.team, true);
    ps.minutesPlayed += minDelta;
  }

  const rawPeriodMins = (state.periodElapsedSec / periodRealDur) * periodGameMins;
  if (rawPeriodMins < periodGameMins) {
    state.inAddedTime = false;
    state.matchMinute = Math.min(targetRegulationMin - 1, baseMin + Math.floor(rawPeriodMins));
    state.matchSecond = Math.floor((rawPeriodMins - Math.floor(rawPeriodMins)) * 60);
  } else {
    if (!state.inAddedTime) {
      state.referee.gesture = 'added_time';
      state.referee.gestureTimer = 3.2;
    }
    state.inAddedTime = true;
    state.matchMinute = targetRegulationMin;
    state.matchSecond = Math.min(59, Math.floor((rawPeriodMins - periodGameMins) * 60));
  }

  const addedTotalMins = Math.max(1, Math.round(state.addedTimeMin));
  const periodEndRealDur = periodRealDur * (1 + addedTotalMins / periodGameMins);

  if (state.periodElapsedSec >= periodEndRealDur) {
    if (state.period === 1) {
      refreshLivePlayerRatings(state);
      state.halftimeTriggered = true;
      state.phase = 'halftime';
      state.matchMinute = 45;
      state.matchSecond = 0;
      state.eventCalloutText = 'DESCANSO • 45:00';
      state.eventCalloutTimer = 1.6;
      futbolAudio.playWhistle('kickoff');
      pushCommentary(
        state,
        `Final de la primera parte (${state.homeClub.shortName} ${state.homeScore}-${state.awayScore} ${state.awayClub.shortName}).`,
        'info'
      );
      return;
    }

    if (state.period === 2) {
      if (state.knockoutTiebreaker && state.homeScore === state.awayScore) {
        refreshLivePlayerRatings(state);
        state.phase = 'extratime_break';
        state.matchMinute = 90;
        state.matchSecond = 0;
        state.eventCalloutText = 'EMPATE • ¡PRÓRROGA!';
        state.eventCalloutTimer = 1.8;
        futbolAudio.playWhistle('kickoff');
        pushCommentary(
          state,
          'Empate al término de los 90 minutos. ¡Habrá prórroga (2x15 min)!',
          'info'
        );
        return;
      }
      refreshLivePlayerRatings(state);
      state.matchMinute = 90;
      state.matchSecond = 0;
      enterFulltimePhase(state);
      pushCommentary(
        state,
        `¡Pitido final! Marcador definitivo: ${state.homeClub.shortName} ${state.homeScore}-${state.awayScore} ${state.awayClub.shortName}.`,
        'info'
      );
      return;
    }

    if (state.period === 3) {
      state.period = 4;
      state.periodElapsedSec = 0;
      state.addedTimeMin = 1;
      state.inAddedTime = false;
      state.matchMinute = 105;
      state.matchSecond = 0;
      resetPositionsForKickoff(state, 'away');
      state.phase = 'kickoff';
      state.phaseTimer = 0.65;
      state.eventCalloutText = 'PRÓRROGA • 2ª PARTE';
      state.eventCalloutTimer = 1.6;
      futbolAudio.playWhistle('kickoff');
      return;
    }

    if (state.period === 4) {
      if (state.homeScore === state.awayScore) {
        initPenaltyShootout(state);
        return;
      }
      refreshLivePlayerRatings(state);
      state.matchMinute = 120;
      state.matchSecond = 0;
      enterFulltimePhase(state);
      pushCommentary(
        state,
        `¡Final de la prórroga! ${state.homeClub.shortName} ${state.homeScore}-${state.awayScore} ${state.awayClub.shortName}.`,
        'info'
      );
      return;
    }
  }

  // AI Tactical Substitutions in 2nd half
  if (Math.random() < dt * 0.14) {
    tryAiSubstitution(state);
  }

  const b = state.ball;
  if (b.pickupCooldown > 0) b.pickupCooldown -= dt;

  // Advantage Rule Resolution (Regla 12)
  const currentOwner = b.ownerId
    ? state.actors.find((a) => a.id === b.ownerId && !a.sentOff) ?? null
    : null;

  if (state.advantageState) {
    state.advantageState.timer -= dt;
    if (currentOwner && currentOwner.team !== state.advantageState.team) {
      // Advantage failed -> pull play back to the foul spot!
      const adv = state.advantageState;
      state.advantageState = null;
      const offender = state.actors.find((a) => a.id === adv.offenderId);
      if (offender && !offender.sentOff) {
        issueFoulAndCard(
          state,
          offender,
          adv.spotX,
          adv.spotY,
          adv.cardType,
          'FALTA (SIN VENTAJA)'
        );
        return;
      }
    } else if (state.advantageState.timer <= 0) {
      // Advantage succeeded! Book offender retroactively if yellow was pending
      const adv = state.advantageState;
      state.advantageState = null;
      if (adv.cardType === 'yellow') {
        const offender = state.actors.find((a) => a.id === adv.offenderId);
        if (offender && !offender.sentOff) {
          offender.yellowCards += 1;
          const offStat = ensureLivePlayerStat(state, offender.player, offender.team, true);
          offStat.yellowCards += 1;
          offStat.foulsCommitted += 1;
          if (offender.team === 'home') state.stats.homeYellowCards += 1;
          else state.stats.awayYellowCards += 1;
          state.eventCalloutText = `AMARILLA TRAS VENTAJA: ${offender.player.name.split(' ')[0].toUpperCase()}`;
          state.eventCalloutTimer = 1.6;
          pushCommentary(
            state,
            `Tarjeta amarilla diferida para ${offender.player.name} tras aplicar la ley de la ventaja.`,
            'card'
          );
        }
      }
    }
  }

  if (currentOwner) {
    if (currentOwner.team === 'home') state.stats.homePossessionFrames += 1;
    else state.stats.awayPossessionFrames += 1;

    // IFAB Law 12: Goalkeeper 6-second rule inside box
    if (currentOwner.isGk && isInsidePenaltyBox(currentOwner.x, currentOwner.y, currentOwner.team)) {
      b.gkHoldTimer += dt;
      if (b.gkHoldTimer > 6.0) {
        b.gkHoldTimer = 0;
        const oppTeam: TeamSide = currentOwner.team === 'home' ? 'away' : 'home';
        const spotX =
          currentOwner.team === 'home' ? GOAL_BOX_DEPTH + 0.4 : PITCH_W - (GOAL_BOX_DEPTH + 0.4);
        pushCommentary(
          state,
          `¡Regla de los 6 segundos! Tiro libre indirecto contra ${currentOwner.player.name}.`,
          'info'
        );
        futbolAudio.playWhistle('foul');
        setupSetPiece(state, 'free_kick_indirect', spotX, currentOwner.y, oppTeam, 'RETENCIÓN +6s • LIBRE INDIRECTO');
        return;
      }
    } else {
      b.gkHoldTimer = 0;
    }
  }

  const activeHome = getActiveActors(state, 'home');
  const homeControlled =
    activeHome.find((a) => a.id === state.controlledId) ??
    activeHome.find((a) => !a.isGk) ??
    activeHome[0];

  const findClosestChaser = (team: TeamSide, excludeId?: string) => {
    let bestId: string | null = null;
    let bestDist = 9999;
    for (const a of getActiveActors(state, team)) {
      if (a.isGk || a.id === excludeId) continue;
      const d = dist(a.x, a.y, b.x, b.y);
      if (d < bestDist) {
        bestDist = d;
        bestId = a.id;
      }
    }
    return bestId;
  };

  const activeAway = getActiveActors(state, 'away');
  const awayControlled = state.remoteAwayInput
    ? activeAway.find((a) => a.id === state.awayControlledId) ??
      activeAway.find((a) => !a.isGk) ??
      activeAway[0] ??
      null
    : null;
  if (state.remoteAwayInput && awayControlled) {
    state.awayControlledId = awayControlled.id;
  }

  const homeChaserId = state.coachAutoMode
    ? findClosestChaser('home')
    : findClosestChaser('home', homeControlled.id);
  const awayChaserId = awayControlled
    ? findClosestChaser('away', awayControlled.id)
    : findClosestChaser('away');

  // Map directional controls into camera-relative world coordinates in Pro 3D perspective
  let moveWorldX = input.moveX;
  let moveWorldY = input.moveY;
  if (state.cameraMode === 'pro_3d') {
    const basis = futbolCameraSystem.computeGoalFocusBasis(
      state.cameraSpotX,
      state.cameraSpotY,
      state.cameraGoalX,
      0,
      'pro_3d'
    );
    moveWorldX = -input.moveY * basis.fwdX + input.moveX * basis.rightX;
    moveWorldY = -input.moveY * basis.fwdY + input.moveX * basis.rightY;
  }

  if (!state.coachAutoMode && b.ownerId === homeControlled.id) {
    const target = findBestPassTarget(state, homeControlled, moveWorldX, moveWorldY);
    state.passTargetId = target ? target.id : null;
  } else {
    state.passTargetId = null;
  }

  // Human-controlled home player
  if (!state.coachAutoMode && !homeControlled.sentOff) {
    if (homeControlled.stunTimer > 0) {
      homeControlled.stunTimer -= dt;
      homeControlled.vx *= 0.85;
      homeControlled.vy *= 0.85;
    } else if (homeControlled.slideTimer > 0) {
      homeControlled.slideTimer -= dt;
      homeControlled.x = clamp(homeControlled.x + homeControlled.vx * dt, 1, PITCH_W - 1);
      homeControlled.y = clamp(homeControlled.y + homeControlled.vy * dt, 1, PITCH_H - 1);
      homeControlled.vx *= 0.94;
      homeControlled.vy *= 0.94;
      if (Math.random() < 0.5) {
        spawnParticles(state, homeControlled.x, homeControlled.y, 1, '#4ade80', 2);
      }
    } else {
      const mag = Math.hypot(moveWorldX, moveWorldY);
      const isSprinting = input.sprint && homeControlled.stamina > 6 && mag > 0.1;
      const fatigueScale = 0.8 + 0.2 * (homeControlled.stamina / 100);
      const pacFactor = (7.4 + (homeControlled.player.stats.pac / 100) * 3.4) * fatigueScale;
      const spd = pacFactor * (isSprinting ? 1.32 : 1.0);
      const rainScale = state.weather === 'lluvia' ? 0.86 : 1.0;

      if (isSprinting) {
        homeControlled.stamina = Math.max(
          0,
          homeControlled.stamina - dt * (state.weather === 'lluvia' ? 18 : 15.5)
        );
      } else {
        homeControlled.stamina = Math.min(100, homeControlled.stamina + dt * 9.5);
      }

      if (mag > 0.08) {
        const nx = moveWorldX / Math.max(1, mag);
        const ny = moveWorldY / Math.max(1, mag);
        const accelBlend = Math.min(
          1,
          dt * (9.2 + (homeControlled.player.stats.dri / 100) * 4.0) * rainScale
        );
        homeControlled.vx += (nx * spd - homeControlled.vx) * accelBlend;
        homeControlled.vy += (ny * spd - homeControlled.vy) * accelBlend;
        homeControlled.x = clamp(homeControlled.x + homeControlled.vx * dt, 1, PITCH_W - 1);
        homeControlled.y = clamp(homeControlled.y + homeControlled.vy * dt, 1, PITCH_H - 1);
        const curSpd = Math.hypot(homeControlled.vx, homeControlled.vy);
        if (curSpd > 0.4) {
          homeControlled.facing = Math.atan2(homeControlled.vy, homeControlled.vx);
        }
        homeControlled.animPhase += dt * curSpd * 1.45;
        if (isSprinting && state.weather === 'lluvia' && Math.random() < 0.35) {
          spawnParticles(state, homeControlled.x, homeControlled.y, 1, '#bae6fd', 2);
        }
      } else {
        const decel = Math.pow(state.weather === 'lluvia' ? 0.87 : 0.8, dt * 60);
        homeControlled.vx *= decel;
        homeControlled.vy *= decel;
        if (Math.hypot(homeControlled.vx, homeControlled.vy) < 0.25) {
          homeControlled.vx = 0;
          homeControlled.vy = 0;
        }
      }

      const hasBall = b.ownerId === homeControlled.id;

      if (input.passPressed) {
        if (hasBall) {
          const target = findBestPassTarget(state, homeControlled, moveWorldX, moveWorldY);
          executePass(state, homeControlled, target, moveWorldX, moveWorldY, input.sprint);
        } else if (!state.lockToPlayerId) {
          const candidate = activeHome
            .filter((a) => !a.isGk && a.id !== homeControlled.id)
            .sort((a, c) => dist(a.x, a.y, b.x, b.y) - dist(c.x, c.y, b.x, b.y))[0];
          if (candidate) {
            state.controlledId = candidate.id;
          }
        }
      }

      if (hasBall && input.shootHeld) {
        state.shootCharge = Math.min(1, state.shootCharge + dt * 1.85);
      }
      if (hasBall && input.shootReleased) {
        const pwr = Math.max(0.42, state.shootCharge);
        const shotAimY = state.cameraMode === 'pro_3d' ? input.moveX : input.moveY;
        executeShot(state, homeControlled, pwr, shotAimY, input.sprint);
        state.shootCharge = 0;
      } else if (!hasBall && input.shootReleased) {
        state.shootCharge = 0;
      }

      if (input.tacklePressed && homeControlled.slideCooldown <= 0) {
        if (hasBall) {
          homeControlled.slideCooldown = 0.85;
          const nearestOppDist = activeAway.reduce(
            (m, o) => Math.min(m, dist(homeControlled.x, homeControlled.y, o.x, o.y)),
            99
          );
          const skill = pickSkillMoveAction(
            homeControlled,
            moveWorldX,
            moveWorldY,
            nearestOppDist,
            input.sprint
          );
          const moveMag = Math.hypot(moveWorldX, moveWorldY);
          const skillAng =
            skill.action === 'skill_drag_back'
              ? homeControlled.facing + Math.PI
              : moveMag > 0.2
              ? Math.atan2(moveWorldY, moveWorldX)
              : homeControlled.facing;
          const skillDir = Math.sin(skillAng - homeControlled.facing) >= 0 ? 1 : -1;
          triggerActorAnimation(homeControlled.anim, skill.action, skill.duration, {
            skillDir,
            force: true,
          });
          homeControlled.facing = skillAng;
          homeControlled.vx = Math.cos(skillAng) * skill.burstSpeed;
          homeControlled.vy = Math.sin(skillAng) * skill.burstSpeed;
          homeControlled.x = clamp(homeControlled.x + Math.cos(skillAng) * 0.85, 1.5, PITCH_W - 1.5);
          homeControlled.y = clamp(homeControlled.y + Math.sin(skillAng) * 0.85, 1.5, PITCH_H - 1.5);
          if (state.eventCalloutTimer <= 0.15) {
            state.eventCalloutText = `✨ ${skill.label}`;
            state.eventCalloutTimer = 0.9;
          }
          spawnParticles(state, homeControlled.x, homeControlled.y, 5, '#86efac', 3);
        } else {
          homeControlled.slideTimer = 0.36;
          homeControlled.slideCooldown = 1.1;
          const ang =
            dist(homeControlled.x, homeControlled.y, b.x, b.y) < 10
              ? Math.atan2(b.y - homeControlled.y, b.x - homeControlled.x)
              : homeControlled.facing;
          homeControlled.vx = Math.cos(ang) * 15.5;
          homeControlled.vy = Math.sin(ang) * 15.5;
          homeControlled.facing = ang;
          triggerActorAnimation(homeControlled.anim, 'def_slide_tackle', 0.38, {
            force: true,
            nextAction: 'def_recover',
            nextDuration: 0.36,
          });
          state.skidMarks.push({
            x1: homeControlled.x,
            y1: homeControlled.y,
            x2: clamp(homeControlled.x + Math.cos(ang) * 3.8, 1, PITCH_W - 1),
            y2: clamp(homeControlled.y + Math.sin(ang) * 3.8, 1, PITCH_H - 1),
            life: 4.5,
          });
          futbolAudio.playTackle();
        }
      }
    }
  }

  // Online Remote Guest-controlled away player
  if (state.remoteAwayInput && awayControlled && !awayControlled.sentOff) {
    const aIn = state.remoteAwayInput;
    if (awayControlled.kickTimer > 0) awayControlled.kickTimer -= dt;
    if (awayControlled.slideCooldown > 0) awayControlled.slideCooldown -= dt;

    if (awayControlled.stunTimer > 0) {
      awayControlled.stunTimer -= dt;
      awayControlled.vx *= 0.85;
      awayControlled.vy *= 0.85;
    } else if (awayControlled.slideTimer > 0) {
      awayControlled.slideTimer -= dt;
      awayControlled.x = clamp(awayControlled.x + awayControlled.vx * dt, 1, PITCH_W - 1);
      awayControlled.y = clamp(awayControlled.y + awayControlled.vy * dt, 1, PITCH_H - 1);
      awayControlled.vx *= 0.94;
      awayControlled.vy *= 0.94;
    } else {
      const mag = Math.hypot(aIn.moveX, aIn.moveY);
      const isSprinting = aIn.sprint && awayControlled.stamina > 6 && mag > 0.1;
      const fatigueScale = 0.8 + 0.2 * (awayControlled.stamina / 100);
      const pacFactor = (7.4 + (awayControlled.player.stats.pac / 100) * 3.4) * fatigueScale;
      const spd = pacFactor * (isSprinting ? 1.32 : 1.0);
      const rainScale = state.weather === 'lluvia' ? 0.86 : 1.0;

      if (isSprinting) {
        awayControlled.stamina = Math.max(
          0,
          awayControlled.stamina - dt * (state.weather === 'lluvia' ? 18 : 15.5)
        );
      } else {
        awayControlled.stamina = Math.min(100, awayControlled.stamina + dt * 9.5);
      }

      if (mag > 0.08) {
        const nx = aIn.moveX / Math.max(1, mag);
        const ny = aIn.moveY / Math.max(1, mag);
        const accelBlend = Math.min(
          1,
          dt * (9.2 + (awayControlled.player.stats.dri / 100) * 4.0) * rainScale
        );
        awayControlled.vx += (nx * spd - awayControlled.vx) * accelBlend;
        awayControlled.vy += (ny * spd - awayControlled.vy) * accelBlend;
        awayControlled.x = clamp(awayControlled.x + awayControlled.vx * dt, 1, PITCH_W - 1);
        awayControlled.y = clamp(awayControlled.y + awayControlled.vy * dt, 1, PITCH_H - 1);
        const curSpd = Math.hypot(awayControlled.vx, awayControlled.vy);
        if (curSpd > 0.4) {
          awayControlled.facing = Math.atan2(awayControlled.vy, awayControlled.vx);
        }
        awayControlled.animPhase += dt * curSpd * 1.45;
      } else {
        const decel = Math.pow(state.weather === 'lluvia' ? 0.87 : 0.8, dt * 60);
        awayControlled.vx *= decel;
        awayControlled.vy *= decel;
        if (Math.hypot(awayControlled.vx, awayControlled.vy) < 0.25) {
          awayControlled.vx = 0;
          awayControlled.vy = 0;
        }
      }

      const awayHasBall = b.ownerId === awayControlled.id;

      if (aIn.passPressed) {
        if (awayHasBall) {
          const target = findBestPassTarget(state, awayControlled, aIn.moveX, aIn.moveY);
          executePass(state, awayControlled, target, aIn.moveX, aIn.moveY, aIn.sprint);
        } else {
          const candidate = activeAway
            .filter((a) => !a.isGk && a.id !== awayControlled.id)
            .sort((a, c) => dist(a.x, a.y, b.x, b.y) - dist(c.x, c.y, b.x, b.y))[0];
          if (candidate) {
            state.awayControlledId = candidate.id;
          }
        }
      }

      const prevCharge = state.awayShootCharge ?? 0;
      if (awayHasBall && aIn.shootHeld) {
        state.awayShootCharge = Math.min(1, prevCharge + dt * 1.85);
      }
      if (awayHasBall && aIn.shootReleased) {
        const pwr = Math.max(0.42, state.awayShootCharge ?? 0.65);
        executeShot(state, awayControlled, pwr, aIn.moveY, aIn.sprint);
        state.awayShootCharge = 0;
      } else if (!awayHasBall && aIn.shootReleased) {
        state.awayShootCharge = 0;
      }

      if (aIn.tacklePressed && awayControlled.slideCooldown <= 0) {
        if (awayHasBall) {
          awayControlled.slideCooldown = 0.85;
          const nearestOppDist = activeHome.reduce(
            (m, o) => Math.min(m, dist(awayControlled.x, awayControlled.y, o.x, o.y)),
            99
          );
          const skill = pickSkillMoveAction(
            awayControlled,
            aIn.moveX,
            aIn.moveY,
            nearestOppDist,
            aIn.sprint
          );
          const moveMag = Math.hypot(aIn.moveX, aIn.moveY);
          const skillAng =
            skill.action === 'skill_drag_back'
              ? awayControlled.facing + Math.PI
              : moveMag > 0.2
              ? Math.atan2(aIn.moveY, aIn.moveX)
              : awayControlled.facing;
          const skillDir = Math.sin(skillAng - awayControlled.facing) >= 0 ? 1 : -1;
          triggerActorAnimation(awayControlled.anim, skill.action, skill.duration, {
            skillDir,
            force: true,
          });
          awayControlled.facing = skillAng;
          awayControlled.vx = Math.cos(skillAng) * skill.burstSpeed;
          awayControlled.vy = Math.sin(skillAng) * skill.burstSpeed;
          awayControlled.x = clamp(awayControlled.x + Math.cos(skillAng) * 0.85, 1.5, PITCH_W - 1.5);
          awayControlled.y = clamp(awayControlled.y + Math.sin(skillAng) * 0.85, 1.5, PITCH_H - 1.5);
          spawnParticles(state, awayControlled.x, awayControlled.y, 5, '#38bdf8', 3);
        } else {
          awayControlled.slideTimer = 0.36;
          awayControlled.slideCooldown = 1.1;
          const ang =
            dist(awayControlled.x, awayControlled.y, b.x, b.y) < 10
              ? Math.atan2(b.y - awayControlled.y, b.x - awayControlled.x)
              : awayControlled.facing;
          awayControlled.vx = Math.cos(ang) * 15.5;
          awayControlled.vy = Math.sin(ang) * 15.5;
          awayControlled.facing = ang;
          triggerActorAnimation(awayControlled.anim, 'def_slide_tackle', 0.38, {
            force: true,
            nextAction: 'def_recover',
            nextDuration: 0.36,
          });
          futbolAudio.playTackle();
        }
      }
    }

    aIn.passPressed = false;
    aIn.shootReleased = false;
    aIn.tacklePressed = false;
    aIn.diveInput = null;
  }

  // Update AI actors (timed for real PerformanceMonitor AI telemetry)
  const aiStartMs = performance.now();
  for (const actor of state.actors) {
    if (actor.sentOff) continue;
    if (actor.kickTimer > 0) actor.kickTimer -= dt;
    if (actor.slideCooldown > 0) actor.slideCooldown -= dt;

    if (!state.coachAutoMode && actor.id === homeControlled.id) continue;
    if (awayControlled && actor.id === awayControlled.id) continue;

    if (actor.stunTimer > 0) {
      actor.stunTimer -= dt;
      actor.vx *= 0.85;
      actor.vy *= 0.85;
      continue;
    }

    if (actor.slideTimer > 0) {
      actor.slideTimer -= dt;
      actor.x = clamp(actor.x + actor.vx * dt, 1, PITCH_W - 1);
      actor.y = clamp(actor.y + actor.vy * dt, 1, PITCH_H - 1);
      actor.vx *= 0.93;
      actor.vy *= 0.93;
      continue;
    }

    if (actor.isGk) {
      updateGoalkeeper(state, actor, dt);
    } else {
      const chaserId = actor.team === 'home' ? homeChaserId : awayChaserId;
      updateOutfieldAi(state, actor, chaserId, dt);
    }
  }
  PerformanceMonitor.recordAiTime(performance.now() - aiStartMs);

  // Open-play strong player-to-player collision detection & injury system
  state.collisionCheckTimer -= dt;
  if (state.collisionCheckTimer <= 0) {
    state.collisionCheckTimer = 0.08;
    const homeActives = getActiveActors(state, 'home');
    const awayActives = getActiveActors(state, 'away');
    let collisionTriggered = false;

    for (const ha of homeActives) {
      if (ha.injured || ha.stunTimer > 0) continue;
      for (const aa of awayActives) {
        if (aa.injured || aa.stunTimer > 0) continue;
        if (ha.isGk && aa.isGk) continue;

        const dx = ha.x - aa.x;
        const dy = ha.y - aa.y;
        const dSq = dx * dx + dy * dy;
        if (dSq >= 1.1664) continue; // 1.08 * 1.08
        const d = Math.sqrt(dSq);

        const relVx = ha.vx - aa.vx;
        const relVy = ha.vy - aa.vy;
        const relV = Math.hypot(relVx, relVy);
        const anySliding = ha.slideTimer > 0 || aa.slideTimer > 0;
        const closingToward = (aa.x - ha.x) * relVx + (aa.y - ha.y) * relVy > 0;

        if ((relV > 11.8 || (anySliding && relV > 10.5)) && (closingToward || d < 0.78)) {
          const nx = dx / Math.max(0.05, d);
          const ny = dy / Math.max(0.05, d);
          ha.x = clamp(ha.x + nx * 0.42, 1, PITCH_W - 1);
          ha.y = clamp(ha.y + ny * 0.42, 1, PITCH_H - 1);
          aa.x = clamp(aa.x - nx * 0.42, 1, PITCH_W - 1);
          aa.y = clamp(aa.y - ny * 0.42, 1, PITCH_H - 1);
          ha.stunTimer = Math.max(ha.stunTimer, 0.36);
          aa.stunTimer = Math.max(aa.stunTimer, 0.36);
          const haPhy = ha.player.stats.phy + (ha.slideTimer > 0 ? 18 : 0);
          const aaPhy = aa.player.stats.phy + (aa.slideTimer > 0 ? 18 : 0);
          const heavier = haPhy >= aaPhy ? ha : aa;
          const lighter = haPhy >= aaPhy ? aa : ha;
          if (heavier.slideTimer <= 0) {
            triggerActorAnimation(heavier.anim, 'def_shoulder_challenge', 0.42);
          }
          if (anySliding || relV > 14.2) {
            const hitFromFront =
              Math.cos(lighter.facing) * (heavier.x - lighter.x) +
                Math.sin(lighter.facing) * (heavier.y - lighter.y) >
              0;
            triggerActorAnimation(
              lighter.anim,
              hitFromFront ? 'foul_fall_backward' : 'foul_fall_forward',
              0.56,
              {
                force: true,
                nextAction: 'foul_get_up',
                nextDuration: 0.45,
              }
            );
          } else {
            triggerActorAnimation(
              lighter.anim,
              relV > 12.8 ? 'foul_trip' : 'foul_shoulder_hit',
              0.44
            );
          }
          spawnParticles(state, (ha.x + aa.x) * 0.5, (ha.y + aa.y) * 0.5, 6, '#86efac', 3.4);
          state.cameraShake = Math.max(state.cameraShake, 0.28);

          const qualifiesForInjury =
            anySliding ? relV > 12.8 : relV > 14.4;
          if (
            qualifiesForInjury &&
            state.injuryCooldown <= 0 &&
            state.stats.homeInjuries + state.stats.awayInjuries < 1
          ) {
            let victim: PitchActor | null = null;
            if (ha.isGk) {
              victim = aa;
            } else if (aa.isGk) {
              victim = ha;
            } else if (ha.slideTimer > 0 && aa.slideTimer <= 0) {
              victim = aa;
            } else if (aa.slideTimer > 0 && ha.slideTimer <= 0) {
              victim = ha;
            } else {
              const haRisk = (100 - ha.player.stats.phy) + (100 - ha.stamina) * 0.5;
              const aaRisk = (100 - aa.player.stats.phy) + (100 - aa.stamina) * 0.5;
              victim = haRisk >= aaRisk ? ha : aa;
            }

            if (victim && !victim.isGk && (anySliding || victim.stamina < 65)) {
              const fatigueBonus = victim.stamina < 45 ? 0.015 : 0;
              const phyBonus = Math.max(0, (82 - victim.player.stats.phy) * 0.0005);
              const speedBonus = Math.max(0, relV - 14.2) * 0.005;
              const injProb = clamp(
                (anySliding ? 0.022 : 0.01) + fatigueBonus + phyBonus + speedBonus,
                0.008,
                0.055
              );
              if (Math.random() < injProb) {
                triggerPlayerInjury(state, victim, relV, anySliding);
                collisionTriggered = true;
                break;
              }
            }
          }

          // Standing heavy push / body-charge foul on the ball carrier (typically no card unless reckless)
          if (!anySliding && (b.ownerId === ha.id || b.ownerId === aa.id) && relV > 12.6) {
            const carrier = b.ownerId === ha.id ? ha : aa;
            const challenger = carrier.id === ha.id ? aa : ha;
            const cDistBall = dist(challenger.x, challenger.y, b.x, b.y);
            if (!challenger.isGk && cDistBall > d + 0.08 && Math.random() < 0.22) {
              const sev = evaluateTackleFoulSeverity(
                state,
                challenger,
                carrier,
                cDistBall,
                d,
                relV * 0.78,
                isInsidePenaltyBox(carrier.x, carrier.y, challenger.team)
              );
              issueFoulAndCard(
                state,
                challenger,
                clamp(carrier.x, 4, PITCH_W - 4),
                clamp(carrier.y, 4, PITCH_H - 4),
                sev.cardType,
                sev.cardType === 'none' ? 'FALTA POR EMPUJÓN' : sev.calloutLabel,
                sev.cardType === 'none'
                  ? `Falta leve de ${challenger.player.name} por carga ilegal sin tarjeta.`
                  : sev.commentaryDetail
              );
              return;
            }
          }
        }
      }
      if (collisionTriggered) break;
    }
  }

  // Soft-body physical spacing so players do not stack inside one another
  const allActives = getActiveActors(state);
  for (let i = 0; i < allActives.length; i++) {
    const p1 = allActives[i];
    if (p1.injured || p1.slideTimer > 0) continue;
    for (let j = i + 1; j < allActives.length; j++) {
      const p2 = allActives[j];
      if (p2.injured || p2.slideTimer > 0) continue;
      const dx = p1.x - p2.x;
      const dy = p1.y - p2.y;
      const dSq = dx * dx + dy * dy;
      if (dSq > 0.0001 && dSq < 0.5184) {
        const d = Math.sqrt(dSq);
        const push = (0.72 - d) * 0.35;
        const nx = dx / d;
        const ny = dy / d;
        p1.x = clamp(p1.x + nx * push, 1, PITCH_W - 1);
        p1.y = clamp(p1.y + ny * push, 1, PITCH_H - 1);
        p2.x = clamp(p2.x - nx * push, 1, PITCH_W - 1);
        p2.y = clamp(p2.y - ny * push, 1, PITCH_H - 1);
      }
    }
  }

  if (!state.coachAutoMode && !state.lockToPlayerId && b.ownerId) {
    const owner = state.actors.find((a) => a.id === b.ownerId && !a.sentOff);
    if (owner && owner.team === 'home' && !owner.isGk && owner.id !== state.controlledId) {
      state.controlledId = owner.id;
    } else if (
      state.remoteAwayInput &&
      owner &&
      owner.team === 'away' &&
      !owner.isGk &&
      owner.id !== state.awayControlledId
    ) {
      state.awayControlledId = owner.id;
    }
  }

  // Update ball motion, tackles, fouls, offsides, goals, restarts
  if (b.ownerId) {
    const owner = state.actors.find((a) => a.id === b.ownerId && !a.sentOff);
    if (!owner) {
      b.ownerId = null;
    } else {
      const reach = 0.85;
      b.x = clamp(owner.x + Math.cos(owner.facing) * reach + owner.anim.ballSyncOffsetX, 0.4, PITCH_W - 0.4);
      b.y = clamp(owner.y + Math.sin(owner.facing) * reach + owner.anim.ballSyncOffsetY, 0.4, PITCH_H - 0.4);
      b.z = owner.anim.ballSyncOffsetZ;
      b.vx = owner.vx;
      b.vy = owner.vy;
      b.vz = 0;

      for (const opp of state.actors) {
        if (opp.sentOff || opp.team === owner.team || opp.stunTimer > 0) continue;
        const d = dist(opp.x, opp.y, b.x, b.y);
        const gkSmotherBox = opp.isGk && isInsidePenaltyBox(opp.x, opp.y, opp.team);
        const stealRadius = gkSmotherBox ? 1.65 : opp.slideTimer > 0 ? 1.85 : 1.1;
        if (d < stealRadius) {
          // 1v1 Goalkeeper Smothering Save inside own penalty box!
          if (gkSmotherBox) {
            const gkDef = opp.player.stats.def + (opp.player.trait === 'Felino' ? 6 : 0);
            const smotherChance = clamp(0.62 + (gkDef - owner.player.stats.dri) * 0.012, 0.42, 0.88);
            if (Math.random() < smotherChance) {
              owner.hasBall = false;
              owner.stunTimer = 0.35;
              b.ownerId = opp.id;
              opp.hasBall = true;
              b.lastTouchTeam = opp.team;
              b.lastTouchPlayerId = opp.player.id;
              b.assisterPlayerId = null;
              b.touchedSinceRestart = true;
              b.offsideSuspectIds = [];
              b.gkHoldTimer = 0;
              opp.kickTimer = 0;
              triggerActorAnimation(opp.anim, 'gk_one_on_one', 0.48, {
                force: true,
                nextAction: 'gk_celebrate_save',
                nextDuration: 0.55,
              });
              triggerActorAnimation(owner.anim, 'foul_lose_balance', 0.42);
              const gkStat = ensureLivePlayerStat(state, opp.player, opp.team, true);
              gkStat.saves += 1;
              if (opp.team === 'home') state.stats.homeSaves += 1;
              else state.stats.awaySaves += 1;
              state.crowdExcitement = Math.min(1, state.crowdExcitement + 0.32);
              spawnImpactRipple(state, b.x, b.y, 0.2, 2.4, '#38bdf8');
              futbolAudio.playSave();
              futbolAudio.playCrowdReaction('ooh');
              state.eventCalloutText = `¡ACHIQUE DE ${opp.player.name.split(' ')[0].toUpperCase()}!`;
              state.eventCalloutTimer = 1.6;
              pushCommentary(
                state,
                `¡Extraordinario achique en mano a mano de ${opp.player.name}!`,
                'save'
              );
              break;
            }
          }
          const bodyDist = dist(opp.x, opp.y, owner.x, owner.y);
          // Tackle foul check (slide hits player before/without clean ball contact)
          const lateSlideFoul =
            opp.slideTimer > 0 && bodyDist < 1.38 && (bodyDist < d + 0.15 || Math.random() < 0.18);

          if (lateSlideFoul) {
            opp.slideTimer = 0;
            opp.stunTimer = 0.85;
            triggerActorAnimation(owner.anim, 'foul_slide_fall', 0.56, {
              force: true,
              nextAction: 'foul_get_up',
              nextDuration: 0.45,
            });

            const inBox = isInsidePenaltyBox(owner.x, owner.y, opp.team);
            const slideImpact = Math.hypot(opp.vx - owner.vx, opp.vy - owner.vy);
            const severity = evaluateTackleFoulSeverity(
              state,
              opp,
              owner,
              d,
              bodyDist,
              slideImpact,
              inBox
            );
            const cardType = severity.cardType;

            // Law 12 Advantage if outside box, not straight red, and attacking team keeps momentum
            if (!inBox && cardType !== 'red' && !state.advantageState && Math.random() < 0.3) {
              state.advantageState = {
                team: owner.team,
                spotX: clamp(owner.x, 4, PITCH_W - 4),
                spotY: clamp(owner.y, 4, PITCH_H - 4),
                offenderId: opp.id,
                cardType,
                timer: 2.3,
              };
              state.referee.gesture = 'advantage';
              state.referee.gestureTimer = 1.9;
              state.eventCalloutText = 'LEY DE LA VENTAJA';
              state.eventCalloutTimer = 1.4;
              pushCommentary(state, 'El árbitro aplica la ley de la ventaja.', 'info');
              break;
            }

            issueFoulAndCard(
              state,
              opp,
              clamp(owner.x, 4, PITCH_W - 4),
              clamp(owner.y, 4, PITCH_H - 4),
              cardType,
              severity.calloutLabel,
              severity.commentaryDetail
            );

            // Check rare strong slide tackle collision for injury
            const fatigueFactor = owner.stamina < 50 ? 0.02 : 0;
            const injProb = clamp(
              0.025 + Math.max(0, slideImpact - 13.5) * 0.008 + fatigueFactor,
              0.02,
              0.08
            );
            if (
              state.injuryCooldown <= 0 &&
              state.stats.homeInjuries + state.stats.awayInjuries < 1 &&
              slideImpact > 12.2 &&
              Math.random() < injProb
            ) {
              triggerPlayerInjury(state, owner, slideImpact, true);
            }
            break;
          }

          const defStrength = opp.player.stats.def + (opp.slideTimer > 0 ? 28 : 0);
          const driStrength = owner.player.stats.dri + 8;
          if (Math.random() < clamp(0.35 + (defStrength - driStrength) * 0.015, 0.2, 0.85)) {
            owner.hasBall = false;
            owner.stunTimer = opp.slideTimer > 0 ? 0.55 : 0.25;
            if (opp.slideTimer <= 0) {
              triggerActorAnimation(opp.anim, 'def_stand_tackle', 0.36);
            }
            triggerActorAnimation(
              owner.anim,
              opp.slideTimer > 0 ? 'def_fall_contact' : 'ctrl_lose_possession',
              0.42,
              opp.slideTimer > 0
                ? { nextAction: 'def_get_up', nextDuration: 0.4 }
                : undefined
            );
            b.ownerId = opp.id;
            opp.hasBall = true;
            b.lastTouchTeam = opp.team;
            b.lastTouchPlayerId = opp.player.id;
            b.assisterPlayerId = null;
            b.touchedSinceRestart = true;
            b.offsideSuspectIds = [];
            b.gkHoldTimer = 0;
            const tStat = ensureLivePlayerStat(state, opp.player, opp.team, true);
            tStat.tackles += 1;
            if (opp.team === 'home') {
              state.stats.homeTackles += 1;
              if (opp.player.isCustomCareer) state.careerPlayerTackles += 1;
              if (!state.lockToPlayerId && !opp.isGk) state.controlledId = opp.id;
            }
            spawnParticles(state, b.x, b.y, 4, '#bbf7d0', 2.5);
            futbolAudio.playKick(0.35);
            break;
          }
        }
      }
    }
  } else {
    // Free ball physics with realistic 2D Magnus curve, wet pitch skip & air drag
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;

    if (Math.abs(b.spin) > 0.05) {
      const spd = Math.hypot(b.vx, b.vy);
      if (spd > 5) {
        const perpX = -b.vy / spd;
        const perpY = b.vx / spd;
        b.vx += perpX * b.spin * dt * 2.4;
        b.vy += perpY * b.spin * dt * 2.4;
      }
      b.spin *= 0.96;
    }

    if (b.z > 0) {
      b.vz -= 15.5 * dt;
      if (b.z <= 0) {
        b.z = 0;
        const impactVz = Math.abs(b.vz);
        if (impactVz > 2.1) {
          b.vz = -b.vz * (state.weather === 'lluvia' ? 0.53 : 0.48);
          if (state.weather === 'lluvia') {
            b.vx *= 1.035;
            b.vy *= 1.035;
            spawnParticles(state, b.x, b.y, 3, '#bae6fd', 2.4);
          }
          if (impactVz > 3.6) {
            futbolAudio.playBounce(impactVz / 10);
          }
        } else {
          b.vz = 0;
        }
      }
    }

    const groundFriction =
      b.z > 0.15 ? 0.992 : state.weather === 'lluvia' ? 0.982 : 0.972;
    b.vx *= Math.pow(groundFriction, dt * 60);
    b.vy *= Math.pow(groundFriction, dt * 60);

    if (Math.hypot(b.vx, b.vy) > 18) {
      b.trail.push({ x: b.x, y: b.y, z: b.z });
      if (b.trail.length > 8) b.trail.shift();
    } else if (b.trail.length > 0) {
      b.trail.shift();
    }

    // Aerial goalkeeper cross claim (inside own box, GK reaches higher with hands than outfield headers!)
    if (b.pickupCooldown <= 0 && b.z >= 1.1 && b.z <= GOAL_HEIGHT + 0.35) {
      let claimedByGk = false;
      for (const actor of state.actors) {
        if (!actor.isGk || actor.sentOff || actor.stunTimer > 0) continue;
        if (!isInsidePenaltyBox(actor.x, actor.y, actor.team)) continue;
        const bSpd = Math.hypot(b.vx, b.vy);
        const gkAerialReach =
          2.05 +
          (actor.diveTimer > 0 ? 0.38 : 0) +
          (actor.player.trait === 'Felino' ? 0.18 : 0) +
          Math.max(0, ((actor.player.heightCm ?? 188) - 185) * 0.015);
        if (dist(actor.x, actor.y, b.x, b.y) < gkAerialReach && b.lastTouchTeam !== actor.team) {
          const gkStat = ensureLivePlayerStat(state, actor.player, actor.team, true);
          gkStat.saves += 1;
          if (actor.team === 'home') state.stats.homeSaves += 1;
          else state.stats.awaySaves += 1;
          state.crowdExcitement = Math.min(1, state.crowdExcitement + 0.34);
          spawnImpactRipple(state, b.x, b.y, b.z, 2.8, '#fef08a');
          futbolAudio.playSave();
          futbolAudio.playCrowdReaction('ooh');

          // High top-corner rocket -> fingertip tip over crossbar / wide for corner!
          if (bSpd > 24 && b.z > 1.78) {
            const clearX = actor.team === 'home' ? -1 : 1; // push past goal line for safe corner
            const sideY = b.y < PITCH_H * 0.5 ? -1 : 1;
            b.vx = clearX * (7.5 + Math.random() * 3.5);
            b.vy = sideY * (9.5 + Math.random() * 4.5);
            b.vz = 4.6 + Math.random() * 1.4;
            b.pickupCooldown = 0.28;
            b.lastTouchTeam = actor.team;
            b.lastTouchPlayerId = actor.player.id;
            b.touchedSinceRestart = true;
            actor.kickTimer = 0.25;
            triggerActorAnimation(actor.anim, 'gk_dive_up', 0.54, {
              force: true,
              nextAction: 'gk_celebrate_save',
              nextDuration: 0.55,
            });
            state.eventCalloutText = `¡VUELO DE ${actor.player.name.split(' ')[0].toUpperCase()}!`;
            state.eventCalloutTimer = 1.75;
            pushCommentary(
              state,
              `¡Atajada antológica de ${actor.player.name} con la yema de los dedos a córner!`,
              'save'
            );
            spawnParticles(state, b.x, b.y, 6, '#fef08a', 3.8);
          } else {
            // Check if under heavy aerial pressure -> punch clearance; otherwise clean high claim
            const oppPressureCount = getActiveActors(
              state,
              actor.team === 'home' ? 'away' : 'home'
            ).filter((o) => dist(o.x, o.y, actor.x, actor.y) < 3.1).length;
            if (oppPressureCount >= 2 && bSpd > 14) {
              const clearX = actor.team === 'home' ? 1 : -1;
              b.vx = clearX * (15 + Math.random() * 5);
              b.vy = (actor.y < PITCH_H * 0.5 ? -1 : 1) * (8 + Math.random() * 5);
              b.vz = 4.2;
              b.pickupCooldown = 0.24;
              b.lastTouchTeam = actor.team;
              b.lastTouchPlayerId = actor.player.id;
              b.touchedSinceRestart = true;
              actor.kickTimer = 0.24;
              triggerActorAnimation(actor.anim, 'gk_punch', 0.48, { force: true });
              state.eventCalloutText = `¡PUÑOS DE ${actor.player.name.split(' ')[0].toUpperCase()}!`;
              state.eventCalloutTimer = 1.45;
              pushCommentary(
                state,
                `¡${actor.player.name} despeja de puños entre la multitud!`,
                'save'
              );
            } else {
              // Confident high-ball claim in the box
              b.ownerId = actor.id;
              actor.hasBall = true;
              b.vx = 0;
              b.vy = 0;
              b.vz = 0;
              b.z = 0;
              b.lastTouchTeam = actor.team;
              b.lastTouchPlayerId = actor.player.id;
              b.touchedSinceRestart = true;
              b.offsideSuspectIds = [];
              b.gkHoldTimer = 0;
              actor.kickTimer = 0;
              triggerActorAnimation(actor.anim, 'gk_catch', 0.46, { force: true });
              state.eventCalloutText = `¡POR ALTO ${actor.player.name.split(' ')[0].toUpperCase()}!`;
              state.eventCalloutTimer = 1.45;
              pushCommentary(
                state,
                `¡${actor.player.name} se impone por arriba y bloca el balón con autoridad!`,
                'save'
              );
            }
          }
          claimedByGk = true;
          break;
        }
      }

      if (!claimedByGk && b.z < 2.45) {
        for (const actor of state.actors) {
          if (actor.sentOff || actor.stunTimer > 0 || actor.isGk) continue;
          const headerReach = 1.45 + Math.max(0, ((actor.player.heightCm ?? 180) - 178) * 0.015);
          if (dist(actor.x, actor.y, b.x, b.y) < headerReach) {
            const isHomeAtk = actor.team === 'home';
            const oppTeam: TeamSide = isHomeAtk ? 'away' : 'home';
            const inOppBox = isInsidePenaltyBox(actor.x, actor.y, oppTeam);
            const inOwnBox = isInsidePenaltyBox(actor.x, actor.y, actor.team);

            if (inOppBox && b.lastTouchTeam === actor.team) {
              const aimCorner = (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.35);
              executeShot(state, actor, 0.72 + Math.random() * 0.2, aimCorner, false, 'open', 0.22, true);
              actor.kickTimer = 0.28;
              state.eventCalloutText = `¡CABEZAZO DE ${actor.player.name.split(' ')[0].toUpperCase()}!`;
              state.eventCalloutTimer = 1.4;
              pushCommentary(state, `¡Imponente remate de cabeza de ${actor.player.name}!`, 'info');
              break;
            } else if (inOwnBox && b.lastTouchTeam !== actor.team) {
              const clearX = isHomeAtk ? 1 : -1;
              b.vx = clearX * (17 + Math.random() * 6);
              b.vy = (actor.y < PITCH_H * 0.5 ? -1 : 1) * (6 + Math.random() * 6);
              b.vz = 4.2;
              b.pickupCooldown = 0.24;
              b.lastTouchTeam = actor.team;
              b.lastTouchPlayerId = actor.player.id;
              b.touchedSinceRestart = true;
              triggerActorAnimation(actor.anim, 'def_jump_block', 0.52, { force: true });
              futbolAudio.playKick(0.55);
              pushCommentary(state, `Despeje de cabeza de ${actor.player.name} alejando el peligro.`, 'info');
              break;
            }
          }
        }
      }
    }

    // Check pickups, deflections, offside, GK box rule & rare handball
    if (b.pickupCooldown <= 0 && b.z < 2.25 && b.ownerId === null) {
      for (const actor of state.actors) {
        if (actor.sentOff || actor.stunTimer > 0) continue;
        const gkInOwnBox = actor.isGk && isInsidePenaltyBox(actor.x, actor.y, actor.team);
        if (!gkInOwnBox && b.z >= 1.9) continue;
        const traitReachBonus = actor.isGk && actor.player.trait === 'Felino' ? 0.2 : 0;
        const diveReachBonus = gkInOwnBox && actor.diveTimer > 0 ? 0.38 : 0;
        const defReachBonus = gkInOwnBox ? Math.max(0, (actor.player.stats.def - 75) * 0.008) : 0;
        const reach = gkInOwnBox
          ? 1.88 + traitReachBonus + diveReachBonus + defReachBonus
          : 1.22;

        if (dist(actor.x, actor.y, b.x, b.y) < reach) {
          // Law 11: Offside check when flagged suspect touches pass from same team
          if (
            b.lastTouchTeam === actor.team &&
            b.offsideSuspectIds.includes(actor.id)
          ) {
            const oppTeam: TeamSide = actor.team === 'home' ? 'away' : 'home';
            if (actor.team === 'home') state.stats.homeOffsides += 1;
            else state.stats.awayOffsides += 1;
            state.offsideFlash = { x: b.offsideLineX, timer: 1.7 };
            state.assistantFlagTimer = 1.85;
            state.assistantFlagSide = actor.y < PITCH_H * 0.5 ? 'top' : 'bottom';
            addStoppageTime(state, 0.35);
            futbolAudio.playWhistle('foul');
            pushCommentary(
              state,
              `¡Fuera de juego de ${actor.player.name}! Tiro libre indirecto.`,
              'info'
            );
            const offsideSpotX = clamp(actor.x, 4, PITCH_W - 4);
            const offsideSpotY = clamp(actor.y, 4, PITCH_H - 4);
            const capturedOffsideLineX = b.offsideLineX;
            const capturedOffsideSide = state.assistantFlagSide;
            setupSetPiece(
              state,
              'free_kick_indirect',
              offsideSpotX,
              offsideSpotY,
              oppTeam,
              '¡FUERA DE JUEGO!'
            );
            if (!state.freeKickChallenge) {
              startMatchCinematic(state, {
                type: 'offside',
                team: actor.team,
                primaryActor: actor,
                spotX: offsideSpotX,
                spotY: offsideSpotY,
                offsideX: capturedOffsideLineX,
                offsideSide: capturedOffsideSide,
                restoreSetPieceCamera: true,
              });
            }
            return;
          }

          const bSpeed = Math.hypot(b.vx, b.vy);

          // Law 12: Accidental handball on high-velocity blocked shot (<1.5% rare realism)
          if (
            !actor.isGk &&
            bSpeed > 24 &&
            b.z > 0.8 &&
            b.lastTouchTeam &&
            b.lastTouchTeam !== actor.team &&
            Math.random() < 0.015
          ) {
            issueFoulAndCard(
              state,
              actor,
              clamp(actor.x, 3, PITCH_W - 3),
              clamp(actor.y, 3, PITCH_H - 3),
              'none',
              isInsidePenaltyBox(actor.x, actor.y, actor.team)
                ? '¡MANO EN EL ÁREA! PENALTI'
                : '¡MANO! TIRO LIBRE'
            );
            return;
          }

          // Realistic deflection/ricochet off defender legs on fierce shots
          if (
            !actor.isGk &&
            bSpeed > 26 &&
            b.lastTouchTeam &&
            b.lastTouchTeam !== actor.team &&
            Math.random() < (actor.player.trait === 'Muralla' ? 0.56 : 0.42)
          ) {
            const ang = Math.atan2(b.y - actor.y, b.x - actor.x) + (Math.random() - 0.5) * 1.1;
            const deflectSpd = bSpeed * 0.42;
            b.vx = Math.cos(ang) * deflectSpd;
            b.vy = Math.sin(ang) * deflectSpd;
            b.vz = 1.6 + Math.random() * 1.8;
            b.pickupCooldown = 0.2;
            b.lastTouchTeam = actor.team;
            b.lastTouchPlayerId = actor.player.id;
            b.touchedSinceRestart = true;
            triggerActorAnimation(actor.anim, 'def_block_shot', 0.44, { force: true });
            spawnParticles(state, b.x, b.y, 4, '#e2e8f0', 3.0);
            futbolAudio.playKick(0.55);
            state.eventCalloutText = '¡BLOQUEO DEFENSIVO!';
            state.eventCalloutTimer = 1.2;
            break;
          }

          // Completed pass (both teams)
          let wasInterception = false;
          if (
            b.lastTouchTeam === actor.team &&
            b.lastTouchPlayerId &&
            b.lastTouchPlayerId !== actor.player.id
          ) {
            const passerStat = state.playerStats[b.lastTouchPlayerId];
            if (passerStat) passerStat.passesCompleted += 1;
            if (actor.team === 'home') {
              state.stats.homePassesCompleted += 1;
            }
          } else if (
            !actor.isGk &&
            b.lastTouchTeam &&
            b.lastTouchTeam !== actor.team &&
            bSpeed > 8
          ) {
            wasInterception = true;
            const intStat = ensureLivePlayerStat(state, actor.player, actor.team, true);
            intStat.interceptions += 1;
          }

          // GK save / parry rebound realism
          let gkMadeSave = false;
          if (actor.isGk && bSpeed > 17 && b.lastTouchTeam !== actor.team) {
            gkMadeSave = true;
            state.crowdExcitement = Math.min(1, state.crowdExcitement + 0.35);
            const gkStat = ensureLivePlayerStat(state, actor.player, actor.team, true);
            gkStat.saves += 1;
            spawnImpactRipple(state, b.x, b.y, b.z, 2.7, '#fef08a');
            if (actor.team === 'home') state.stats.homeSaves += 1;
            else state.stats.awaySaves += 1;
            futbolAudio.playSave();
            futbolAudio.playCrowdReaction('ooh');

            const felinoBonus = actor.player.trait === 'Felino' ? 5 : 0;
            const parryThreshold = 33 + (actor.player.stats.def + felinoBonus - 75) * 0.28;
            if (bSpeed > parryThreshold && Math.random() < 0.44) {
              // Smart parry direction: deflect AWAY from opposing strikers toward the safer wing!
              const oppAttackers = getActiveActors(
                state,
                actor.team === 'home' ? 'away' : 'home'
              ).filter((o) => isInsidePenaltyBox(o.x, o.y, actor.team));
              const topThreat = oppAttackers.filter((o) => o.y < PITCH_H * 0.5).length;
              const botThreat = oppAttackers.filter((o) => o.y >= PITCH_H * 0.5).length;
              const clearDirX = actor.team === 'home' ? 1 : -1;
              const sideDirY =
                topThreat !== botThreat
                  ? topThreat > botThreat
                    ? 1
                    : -1
                  : actor.y < PITCH_H * 0.5
                  ? -1
                  : 1;
              b.vx = clearDirX * (9.5 + Math.random() * 5.5);
              b.vy = sideDirY * (10.5 + Math.random() * 5.5);
              b.vz = 2.8 + Math.random() * 1.5;
              b.pickupCooldown = 0.24;
              b.lastTouchTeam = actor.team;
              b.lastTouchPlayerId = actor.player.id;
              b.touchedSinceRestart = true;
              actor.kickTimer = 0.22;
              actor.diveTimer = Math.min(actor.diveTimer, 0.14); // Quick get-up for double saves!
              triggerActorAnimation(actor.anim, 'gk_parry', 0.44, { force: true });
              state.eventCalloutText = `¡DESPEJE DE ${actor.player.name.split(' ')[0].toUpperCase()}!`;
              state.eventCalloutTimer = 1.6;
              pushCommentary(
                state,
                `¡Despeje inteligente al costado de ${actor.player.name} alejando el peligro!`,
                'save'
              );
              spawnParticles(state, b.x, b.y, 5, '#fef08a', 3.5);
              break;
            }

            const isCloseRangeSave = bSpeed > 23 && Math.abs(b.x - (actor.team === 'home' ? 0 : PITCH_W)) < 11;
            triggerActorAnimation(
              actor.anim,
              isCloseRangeSave ? 'gk_close_save' : 'gk_catch',
              0.46,
              bSpeed > 25
                ? { force: true, nextAction: 'gk_celebrate_save', nextDuration: 0.55 }
                : { force: true }
            );
            state.eventCalloutText = `¡PARADÓN DE ${actor.player.name.split(' ')[0].toUpperCase()}!`;
            state.eventCalloutTimer = 1.6;
            pushCommentary(state, `¡Atajada segura de ${actor.player.name}!`, 'save');
          }

          // Law 12: Back-pass rule — if teammate passed to GK, GK must play with feet immediately
          const isBackPass = actor.isGk && b.lastTouchTeam === actor.team && b.lastTouchPlayerId !== actor.player.id;

          b.ownerId = actor.id;
          actor.hasBall = true;
          b.lastTouchTeam = actor.team;
          b.lastTouchPlayerId = actor.player.id;
          b.touchedSinceRestart = true;
          b.offsideSuspectIds = [];
          b.gkHoldTimer = 0;

          // Trigger ball reception / interception / loose-ball GK collection animation
          if (actor.isGk) {
            if (!gkMadeSave && !isBackPass) {
              triggerActorAnimation(actor.anim, 'gk_collect', 0.42);
            }
          } else if (wasInterception) {
            triggerActorAnimation(actor.anim, 'def_intercept', 0.36);
          } else {
            const approachAng = Math.atan2(b.y - actor.y, b.x - actor.x);
            const relSide = Math.sin(approachAng - actor.facing);
            const ctrlFoot: 'right' | 'left' =
              Math.abs(relSide) > 0.25
                ? relSide > 0
                  ? 'left'
                  : 'right'
                : actor.player.preferredFoot === 'Izq'
                ? 'left'
                : 'right';
            const recvAction: AnimActionId =
              b.z > 0.65
                ? 'ctrl_receive_high'
                : bSpeed > 15
                ? 'ctrl_first_touch'
                : 'ctrl_receive_ground';
            triggerActorAnimation(actor.anim, recvAction, 0.34, { foot: ctrlFoot });
          }

          // First-touch realism: heavy fast passes carry slight touch lag if player is tired or low dribbling
          if (!actor.isGk && bSpeed > 20 && actor.player.stats.dri < 82 && actor.stamina < 45) {
            actor.stunTimer = 0.08;
          }

          if (isBackPass) {
            actor.kickTimer = 0.35; // Quick clearance with feet
          }

          if (actor.team === 'home' && !state.lockToPlayerId && !actor.isGk) {
            state.controlledId = actor.id;
          }
          break;
        }
      }
    }

    // Check Goalpost / Crossbar / Goal Scoring (Regla 10)
    const inGoalMouthY = b.y >= GOAL_Y_MIN && b.y <= GOAL_Y_MAX;
    const hitPostLeft =
      b.x <= 0.35 &&
      b.z <= GOAL_HEIGHT + 0.25 &&
      (Math.abs(b.y - GOAL_Y_MIN) < 0.48 || Math.abs(b.y - GOAL_Y_MAX) < 0.48);
    const hitPostRight =
      b.x >= PITCH_W - 0.35 &&
      b.z <= GOAL_HEIGHT + 0.25 &&
      (Math.abs(b.y - GOAL_Y_MIN) < 0.48 || Math.abs(b.y - GOAL_Y_MAX) < 0.48);
    const hitCrossbarLeft =
      b.x <= 0.35 && inGoalMouthY && Math.abs(b.z - GOAL_HEIGHT) < 0.34;
    const hitCrossbarRight =
      b.x >= PITCH_W - 0.35 && inGoalMouthY && Math.abs(b.z - GOAL_HEIGHT) < 0.34;

    if (hitPostLeft || hitPostRight || hitCrossbarLeft || hitCrossbarRight) {
      const isCrossbar = hitCrossbarLeft || hitCrossbarRight;
      b.vx = -b.vx * 0.6;
      if (isCrossbar) b.vz = -Math.abs(b.vz) * 0.42 + 1.8;
      b.x = hitPostLeft || hitCrossbarLeft ? 0.55 : PITCH_W - 0.55;
      state.cameraShake = Math.max(state.cameraShake, 0.78);
      futbolAudio.playPostHit();
      futbolAudio.playCrowdReaction('ooh');
      state.eventCalloutText = isCrossbar ? '¡AL LARGUERO!' : '¡BALÓN AL PALO!';
      state.eventCalloutTimer = 1.6;
      pushCommentary(
        state,
        isCrossbar
          ? '¡Trallazo al LARGUERO! El metal salva la portería.'
          : '¡El remate se estrella violentamente contra el poste!',
        'info'
      );
      spawnParticles(state, b.x, b.y, 8, '#f8fafc', 4.4);
      spawnImpactRipple(state, b.x, b.y, b.z, 3.2, '#f8fafc');
      // Shooter reacts in disbelief (hands on head!) after hitting the woodwork
      if (b.lastTouchPlayerId) {
        const missedShooter = state.actors.find(
          (a) => a.player.id === b.lastTouchPlayerId && !a.sentOff
        );
        if (missedShooter) {
          triggerActorAnimation(missedShooter.anim, 'celeb_disappoint', 1.1, { force: true });
        }
      }
    } else if (inGoalMouthY && b.z <= GOAL_HEIGHT && (b.x < -0.25 || b.x > PITCH_W + 0.25)) {
      const scoringTeam: TeamSide = b.x > PITCH_W + 0.25 ? 'home' : 'away';

      // IFAB Law 10 / 13 / 15: Cannot score directly from a throw-in or indirect free kick without another touch!
      if (
        !b.touchedSinceRestart &&
        (b.lastPlayOrigin === 'throw_in' || b.lastPlayOrigin === 'free_kick_indirect')
      ) {
        const defTeam: TeamSide = scoringTeam === 'home' ? 'away' : 'home';
        pushCommentary(
          state,
          'Gol anulado: el balón entró directamente sin segundo toque desde un saque/libre indirecto.',
          'info'
        );
        futbolAudio.playWhistle('foul');
        setupSetPiece(
          state,
          'goal_kick',
          defTeam === 'home' ? GOAL_BOX_DEPTH : PITCH_W - GOAL_BOX_DEPTH,
          PITCH_H * 0.5,
          defTeam,
          'GOL ANULADO • SAQUE DE PUERTA'
        );
        return;
      }

      const scoringClub = scoringTeam === 'home' ? state.homeClub : state.awayClub;

      if (scoringTeam === 'home') {
        state.homeScore += 1;
        state.netRippleRight = 1.0;
      } else {
        state.awayScore += 1;
        state.netRippleLeft = 1.0;
      }
      state.cameraShake = 0.95;
      addStoppageTime(state, 0.6);
      futbolAudio.playNetSwish();

      const scorerObj =
        scoringClub.roster.find((p) => p.id === b.lastTouchPlayerId) ??
        scoringClub.roster[9] ??
        scoringClub.roster[0];
      scorerObj.goals += 1;
      const scorerLiveStat = ensureLivePlayerStat(state, scorerObj, scoringTeam, true);
      scorerLiveStat.goals += 1;
      if (scorerObj.isCustomCareer) state.careerPlayerGoals += 1;

      const concedingTeam: TeamSide = scoringTeam === 'home' ? 'away' : 'home';
      const concedingGk = getActiveActors(state, concedingTeam).find((a) => a.isGk);
      if (concedingGk) {
        const cGkStat = ensureLivePlayerStat(state, concedingGk.player, concedingTeam, true);
        cGkStat.goalsConceded += 1;
        triggerActorAnimation(concedingGk.anim, 'gk_concede_react', 2.2, { force: true });
      }
      const scorerActorObj =
        getActiveActors(state, scoringTeam).find((a) => a.player.id === scorerObj.id) ?? null;
      const goalNum = state.goals.length + 1;
      for (const mate of getActiveActors(state, scoringTeam)) {
        const isTheScorer = scorerActorObj !== null && mate.id === scorerActorObj.id;
        const distToScorer = scorerActorObj
          ? dist(mate.x, mate.y, scorerActorObj.x, scorerActorObj.y)
          : 12;
        const celebAction = pickGoalCelebrationAction(
          isTheScorer,
          mate.slotIndex,
          goalNum,
          distToScorer
        );
        triggerActorAnimation(mate.anim, celebAction, 2.5, { force: true });
        if (isTheScorer && celebAction === 'celeb_knee_slide') {
          spawnParticles(state, mate.x, mate.y, 6, '#4ade80', 2.4);
        }
      }
      state.referee.gesture = 'goal_point';
      state.referee.gestureTimer = 2.4;

      let assisterName: string | undefined;
      if (b.assisterPlayerId && b.assisterPlayerId !== scorerObj.id) {
        const assisterObj = scoringClub.roster.find((p) => p.id === b.assisterPlayerId);
        if (assisterObj) {
          assisterObj.assists += 1;
          const assisterLiveStat = ensureLivePlayerStat(state, assisterObj, scoringTeam, true);
          assisterLiveStat.assists += 1;
          assisterName = assisterObj.name;
          if (assisterObj.isCustomCareer) state.careerPlayerAssists += 1;
        }
      }

      refreshLivePlayerRatings(state);

      state.goals.push({
        team: scoringTeam,
        scorerName: scorerObj.name,
        scorerId: scorerObj.id,
        assisterName,
        minute: Math.max(1, state.matchMinute),
        isPenalty: b.lastPlayOrigin === 'penalty',
      });

      state.phase = 'goal_celebration';
      state.phaseTimer = 2.75;
      state.replayActive = false;
      state.replayGoalX = scoringTeam === 'home' ? PITCH_W : 0;
      state.crowdExcitement = 1.0;
      state.advantageState = null;
      state.goalBannerText = `¡GOL DE ${scoringClub.shortName}!`;
      state.goalSubText = `${scorerObj.name} (${Math.max(1, state.matchMinute)}')${b.lastPlayOrigin === 'penalty' ? ' (P)' : ''}`;
      pushCommentary(
        state,
        `¡GOOOL de ${scoringClub.shortName}! Marca ${scorerObj.name}${assisterName ? ` a pase de ${assisterName}` : ''}.`,
        'goal'
      );
      const gxSpot = clamp(b.x, 0.5, PITCH_W - 0.5);
      spawnParticles(state, gxSpot, b.y, 18, '#facc15', 6.2);
      spawnParticles(state, gxSpot, b.y, 14, scoringClub.primaryColor, 5.6);
      spawnParticles(state, gxSpot, b.y, 10, scoringClub.secondaryColor, 5.2);
      spawnImpactRipple(state, gxSpot, b.y, 0.4, 4.5, '#facc15');
      futbolAudio.playWhistle('kickoff');
      futbolAudio.playGoalCheer();
      if (!state.freeKickChallenge) {
        startMatchCinematic(state, {
          type: 'goal',
          team: scoringTeam,
          primaryActor: scorerActorObj,
          spotX: scorerActorObj?.x ?? gxSpot,
          spotY: scorerActorObj?.y ?? b.y,
          goalScorer: scorerObj,
          goalAssisterName: assisterName,
          isPenaltyGoal: b.lastPlayOrigin === 'penalty',
        });
      }
      return;
    }

    // Touchlines Out-of-Bounds -> Throw-In (Regla 15)
    if (b.y < 0 || b.y > PITCH_H) {
      const restartTeam: TeamSide = b.lastTouchTeam === 'home' ? 'away' : 'home';
      setupSetPiece(
        state,
        'throw_in',
        clamp(b.x, 3, PITCH_W - 3),
        b.y < 0 ? 0.5 : PITCH_H - 0.5,
        restartTeam,
        'SAQUE DE BANDA'
      );
      return;
    }

    // Goal Lines Out-of-Bounds -> Goal Kick (Regla 16) or Corner Kick (Regla 17)
    if (b.x < -0.5 || b.x > PITCH_W + 0.5) {
      const attackingHome = b.x > PITCH_W + 0.5;
      const lastWasAttacking =
        (attackingHome && b.lastTouchTeam === 'home') ||
        (!attackingHome && b.lastTouchTeam === 'away');

      if (lastWasAttacking) {
        // Trigger disappointment reaction when an attacker's shot goes narrowly wide/over
        if (b.lastTouchPlayerId && Math.abs(b.y - PITCH_H * 0.5) < 9.5) {
          const missedAttacker = state.actors.find(
            (a) => a.player.id === b.lastTouchPlayerId && !a.sentOff
          );
          if (missedAttacker) {
            triggerActorAnimation(missedAttacker.anim, 'celeb_disappoint', 0.95);
          }
        }
        const defTeam: TeamSide = attackingHome ? 'away' : 'home';
        setupSetPiece(
          state,
          'goal_kick',
          defTeam === 'home' ? GOAL_BOX_DEPTH : PITCH_W - GOAL_BOX_DEPTH,
          b.y < PITCH_H * 0.5 ? GOAL_BOX_Y_MIN + 1.0 : GOAL_BOX_Y_MAX - 1.0,
          defTeam,
          'SAQUE DE PUERTA'
        );
      } else {
        const atkTeam: TeamSide = attackingHome ? 'home' : 'away';
        if (atkTeam === 'home') state.stats.homeCorners += 1;
        else state.stats.awayCorners += 1;
        pushCommentary(
          state,
          `Saque de esquina a favor de ${atkTeam === 'home' ? state.homeClub.shortName : state.awayClub.shortName}.`,
          'info'
        );
        setupSetPiece(
          state,
          'corner',
          atkTeam === 'home' ? PITCH_W - 0.9 : 0.9,
          b.y < PITCH_H * 0.5 ? 0.9 : PITCH_H - 0.9,
          atkTeam,
          'SAQUE DE ESQUINA'
        );
      }
      return;
    }
  }

  // Referee smooth positioning near play
  const refTargetX = clamp(b.x - 6, 12, PITCH_W - 12);
  const refTargetY = clamp(b.y < PITCH_H * 0.5 ? b.y + 11 : b.y - 11, 8, PITCH_H - 8);
  const rdx = refTargetX - state.referee.x;
  const rdy = refTargetY - state.referee.y;
  const rd = Math.hypot(rdx, rdy);
  if (rd > 0.5) {
    const rSpd = Math.min(7.2, rd * 2.4);
    state.referee.vx = (rdx / rd) * rSpd;
    state.referee.vy = (rdy / rd) * rSpd;
    state.referee.x += state.referee.vx * dt;
    state.referee.y += state.referee.vy * dt;
    state.referee.facing = Math.atan2(b.y - state.referee.y, b.x - state.referee.x);
    state.referee.animPhase += dt * rSpd * 1.3;
  } else {
    state.referee.vx = 0;
    state.referee.vy = 0;
  }

  // Smooth broadcast camera tracking over the full 2100 × 1360 (105m × 68m) stadium pitch
  const camTargetX = clamp(
    b.x * 0.78 + homeControlled.x * 0.22,
    4,
    PITCH_W - 4
  );
  const camTargetY = clamp(
    b.y * 0.75 + homeControlled.y * 0.25,
    3,
    PITCH_H - 3
  );
  state.cameraX += (camTargetX - state.cameraX) * Math.min(1, dt * 4.5);
  state.cameraY += (camTargetY - state.cameraY) * Math.min(1, dt * 4.5);

  // Smooth Pro 3D behind-the-player tracking camera (matching Free Kick 3D visual perspective during open play)
  if (state.cameraMode === 'pro_3d') {
    const focusX = state.coachAutoMode
      ? b.x
      : Math.min(homeControlled.x + 1.6, b.x * 0.45 + homeControlled.x * 0.55 + 1.6);
    const focusY = state.coachAutoMode
      ? b.y
      : homeControlled.y * 0.62 + b.y * 0.38;
    const targetSpotX = clamp(focusX, 3.0, PITCH_W - 6.5);
    const targetSpotY = clamp(focusY, 5.5, PITCH_H - 5.5);
    const blend = Math.min(1, dt * 6.2);
    state.cameraSpotX += (targetSpotX - state.cameraSpotX) * blend;
    state.cameraSpotY += (targetSpotY - state.cameraSpotY) * blend;
    state.cameraGoalX = PITCH_W;
    state.cameraLateral = 0;
  }

  // Advance per-actor animation state machine across all active players & goalkeepers
  updateAllActorAnimations(state, dt);

  // Capture lightweight rolling replay buffer (~28 Hz, last ~2.8s)
  state.replaySampleAccum += dt;
  if (state.replaySampleAccum >= 0.034) {
    state.replaySampleAccum = 0;
    state.replayBuffer.push({
      ballX: b.x,
      ballY: b.y,
      ballZ: b.z,
      ballVx: b.vx,
      ballVy: b.vy,
      ballSpin: b.spin,
      netRippleLeft: state.netRippleLeft,
      netRippleRight: state.netRippleRight,
      actors: state.actors
        .filter((a) => !a.sentOff)
        .map((a) => ({
          id: a.id,
          x: a.x,
          y: a.y,
          vx: a.vx,
          vy: a.vy,
          facing: a.facing,
          animPhase: a.animPhase,
          kickTimer: a.kickTimer,
          diveDir: a.diveDir,
          diveTimer: a.diveTimer,
          slideTimer: a.slideTimer,
          animAction: a.anim.action,
          animProgress:
            a.anim.actionDuration > 0
              ? Math.min(1, a.anim.actionTime / a.anim.actionDuration)
              : 0.5,
          animFoot: a.anim.foot,
        })),
    });
    if (state.replayBuffer.length > 82) {
      state.replayBuffer.shift();
    }
  }
}
