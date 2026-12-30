import { Club, FootballPlayer, PITCH_H, PITCH_W } from './futbolData';
import { triggerActorAnimation } from './futbolAnimation';
import { futbolAudio } from './futbolAudio';
import { futbolCameraSystem } from './FutbolProScene';
import type { MatchRuntimeState, PitchActor, TeamSide } from './futbolEngine';

export type CinematicEventType =
  | 'yellow_card'
  | 'red_card'
  | 'double_yellow_card'
  | 'goal'
  | 'foul'
  | 'penalty_prep'
  | 'free_kick_prep'
  | 'injury'
  | 'substitution'
  | 'offside'
  | 'fulltime';

export interface CinematicExtraActor {
  id: string;
  kind:
    | 'medic'
    | 'fourth_official'
    | 'sub_out_player'
    | 'sub_in_player'
    | 'expelled_player'
    | 'injured_player';
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  animPhase: number;
  kneeling?: boolean;
  carryingBag?: boolean;
  carryingStretcher?: boolean;
  boardOutNum?: number;
  boardInNum?: number;
  highFive?: number;
  headDown?: boolean;
  player?: FootballPlayer;
  club?: Club;
  team?: TeamSide;
}

export interface CinematicBroadcastCard {
  tag: string;
  accentColor: string;
  team: TeamSide | 'neutral';
  clubShortName: string;
  clubPrimary: string;
  clubSecondary: string;
  title: string;
  subtitle: string;
  playerNumber?: number;
  secondaryNumber?: number;
  minuteLabel: string;
  icon:
    | 'yellow_card'
    | 'red_card'
    | 'double_yellow'
    | 'goal'
    | 'foul'
    | 'penalty'
    | 'free_kick'
    | 'injury'
    | 'substitution'
    | 'offside'
    | 'fulltime';
}

export interface SavedActorPose {
  id: string;
  x: number;
  y: number;
  facing: number;
}

export interface MatchCinematicState {
  id: string;
  type: CinematicEventType;
  elapsed: number;
  duration: number;
  skippableAfter: number;
  focusX: number;
  focusY: number;
  startFocusX: number;
  startFocusY: number;
  endFocusX: number;
  endFocusY: number;
  startLookAngle: number;
  endLookAngle: number;
  startCamBack: number;
  endCamBack: number;
  startCamHeight: number;
  endCamHeight: number;
  letterboxWeight: number;
  primaryActorId?: string;
  secondaryActorId?: string;
  team: TeamSide | 'neutral';
  cardColor?: 'yellow' | 'red' | 'double_yellow';
  offsideX?: number;
  offsideSide?: 'top' | 'bottom';
  spotX?: number;
  spotY?: number;
  extraActors: CinematicExtraActor[];
  card: CinematicBroadcastCard;
  savedPositions: SavedActorPose[];
  savedRefereePos?: { x: number; y: number; facing: number };
  blocksSimulation: boolean;
  audioBeatFired: boolean;
  secondaryBeatFired: boolean;
  restoreSetPieceCamera: boolean;
  followUpType?: 'penalty_prep' | 'free_kick_prep' | null;
}

export interface StartCinematicOptions {
  type: CinematicEventType;
  team?: TeamSide | 'neutral';
  primaryActor?: PitchActor | null;
  secondaryActor?: PitchActor | null;
  spotX?: number;
  spotY?: number;
  offsideX?: number;
  offsideSide?: 'top' | 'bottom';
  reasonText?: string;
  subOutPlayer?: FootballPlayer;
  subInPlayer?: FootballPlayer;
  subClub?: Club;
  injuryReason?: string;
  injurySeverity?: 'moderada' | 'grave';
  restoreSetPieceCamera?: boolean;
  followUpType?: 'penalty_prep' | 'free_kick_prep' | null;
  goalScorer?: FootballPlayer;
  goalAssisterName?: string;
  isPenaltyGoal?: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function formatMinuteLabel(state: MatchRuntimeState): string {
  const min = Math.max(1, state.matchMinute);
  if (state.inAddedTime) {
    const base = state.period === 1 ? 45 : state.period === 2 ? 90 : state.period === 3 ? 105 : 120;
    const extra = Math.max(1, Math.min(9, Math.ceil(state.matchSecond / 15)));
    return `${base}+${extra}'`;
  }
  return `${min}'`;
}

function computeSafeLookAngle(focusX: number, focusY: number, preferredAngle: number): number {
  // Prefer camera eye positioned toward the pitch interior so stands don't block close-ups
  let ang = preferredAngle;
  const eyeX = focusX - Math.cos(ang) * 6;
  const eyeY = focusY - Math.sin(ang) * 6;
  if (eyeY < 2.2) {
    ang = Math.atan2(-Math.abs(Math.sin(ang)) - 0.35, Math.cos(ang));
  } else if (eyeY > PITCH_H - 2.2) {
    ang = Math.atan2(Math.abs(Math.sin(ang)) + 0.35, Math.cos(ang));
  }
  if (eyeX < 1.5) {
    ang = Math.atan2(Math.sin(ang), -Math.abs(Math.cos(ang)) - 0.2);
  } else if (eyeX > PITCH_W - 1.5) {
    ang = Math.atan2(Math.sin(ang), Math.abs(Math.cos(ang)) + 0.2);
  }
  return ang;
}

function moveToward(
  obj: { x: number; y: number; vx: number; vy: number; facing: number; animPhase: number },
  tx: number,
  ty: number,
  speed: number,
  dt: number,
  stopDist = 0.25
): boolean {
  const dx = tx - obj.x;
  const dy = ty - obj.y;
  const d = Math.hypot(dx, dy);
  if (d <= stopDist) {
    obj.vx = 0;
    obj.vy = 0;
    return true;
  }
  const stepSpd = Math.min(speed, d / Math.max(0.016, dt));
  obj.vx = (dx / d) * stepSpd;
  obj.vy = (dy / d) * stepSpd;
  obj.x += obj.vx * dt;
  obj.y += obj.vy * dt;
  obj.facing = Math.atan2(dy, dx);
  obj.animPhase += dt * Math.max(2.5, stepSpd * 1.65);
  return false;
}

function buildClubInfo(state: MatchRuntimeState, team: TeamSide | 'neutral') {
  if (team === 'home') {
    return {
      club: state.homeClub,
      shortName: state.homeClub.shortName,
      primary: state.homeClub.primaryColor,
      secondary: state.homeClub.secondaryColor,
    };
  }
  if (team === 'away') {
    return {
      club: state.awayClub,
      shortName: state.awayClub.shortName,
      primary: state.awayClub.primaryColor,
      secondary: state.awayClub.secondaryColor,
    };
  }
  return {
    club: state.homeClub,
    shortName: `${state.homeClub.shortName} - ${state.awayClub.shortName}`,
    primary: '#facc15',
    secondary: '#0f172a',
  };
}

/**
 * Starts a choreographed match-event cinematic with dynamic 3D camera framing,
 * character animations, extra broadcast actors (medics, 4th official, outgoing sub),
 * and contextual broadcast overlay graphics.
 */
export function startMatchCinematic(
  state: MatchRuntimeState,
  opts: StartCinematicOptions
): MatchCinematicState {
  const onlineScale = state.isOnlineMatch ? 0.68 : 1.0;
  const team: TeamSide | 'neutral' =
    opts.team ?? opts.primaryActor?.team ?? 'neutral';
  const clubMeta = buildClubInfo(state, team);
  const minuteLabel = formatMinuteLabel(state);
  const id = `cin-${opts.type}-${Date.now()}-${Math.floor(Math.random() * 999)}`;

  const spotX = clamp(opts.spotX ?? opts.primaryActor?.x ?? state.ball.x, 2, PITCH_W - 2);
  const spotY = clamp(opts.spotY ?? opts.primaryActor?.y ?? state.ball.y, 2, PITCH_H - 2);

  let duration = 2.4 * onlineScale;
  let blocksSimulation = true;
  let startFocusX = spotX;
  let startFocusY = spotY;
  let endFocusX = spotX;
  let endFocusY = spotY;
  let startLookAngle = computeSafeLookAngle(spotX, spotY, -Math.PI * 0.42);
  let endLookAngle = startLookAngle + 0.24;
  let startCamBack = 7.2;
  let endCamBack = 5.1;
  let startCamHeight = 2.45;
  let endCamHeight = 1.95;

  const extraActors: CinematicExtraActor[] = [];
  const savedPositions: SavedActorPose[] = [];
  let savedRefereePos: { x: number; y: number; facing: number } | undefined;
  let cardColor: 'yellow' | 'red' | 'double_yellow' | undefined;

  let card: CinematicBroadcastCard = {
    tag: 'EVENTO DEL PARTIDO',
    accentColor: '#38bdf8',
    team,
    clubShortName: clubMeta.shortName,
    clubPrimary: clubMeta.primary,
    clubSecondary: clubMeta.secondary,
    title: opts.primaryActor?.player.name ?? clubMeta.shortName,
    subtitle: opts.reasonText ?? '',
    playerNumber: opts.primaryActor?.player.number,
    minuteLabel,
    icon: 'foul',
  };

  const primary = opts.primaryActor ?? null;
  const secondary = opts.secondaryActor ?? null;

  switch (opts.type) {
    case 'yellow_card':
    case 'red_card':
    case 'double_yellow_card': {
      cardColor =
        opts.type === 'red_card'
          ? 'red'
          : opts.type === 'double_yellow_card'
          ? 'double_yellow'
          : 'yellow';
      duration = (opts.type === 'yellow_card' ? 2.65 : 3.05) * onlineScale;

      const offenderX = primary ? clamp(primary.x, 5, PITCH_W - 5) : spotX;
      const offenderY = primary ? clamp(primary.y, 5, PITCH_H - 5) : spotY;

      savedRefereePos = {
        x: state.referee.x,
        y: state.referee.y,
        facing: state.referee.facing,
      };
      if (primary && !primary.sentOff) {
        savedPositions.push({
          id: primary.id,
          x: primary.x,
          y: primary.y,
          facing: primary.facing,
        });
      }

      // Position referee 4.8m away so the viewer clearly watches him jog in and brandish the card
      const refApproachSide = offenderX > PITCH_W * 0.5 ? -1 : 1;
      state.referee.x = clamp(offenderX + refApproachSide * 4.6, 3, PITCH_W - 3);
      state.referee.y = clamp(offenderY + (offenderY > PITCH_H * 0.5 ? -2.2 : 2.2), 3, PITCH_H - 3);
      state.referee.facing = Math.atan2(offenderY - state.referee.y, offenderX - state.referee.x);
      state.referee.gesture = 'whistle';
      state.referee.gestureTimer = 0.85;
      state.referee.cardColor = cardColor;
      state.referee.cardTimer = 0; // Raised dramatically mid-cinematic when referee reaches player

      // If player was sent off (red / double yellow), spawn a visual expelled_player actor so they stay visible for the card + walk-off!
      if (primary && primary.sentOff) {
        const expClub = primary.team === 'home' ? state.homeClub : state.awayClub;
        extraActors.push({
          id: `expelled-${primary.id}`,
          kind: 'expelled_player',
          x: offenderX,
          y: offenderY,
          vx: 0,
          vy: 0,
          facing: Math.atan2(state.referee.y - offenderY, state.referee.x - offenderX),
          animPhase: primary.animPhase,
          headDown: false,
          player: primary.player,
          club: expClub,
          team: primary.team,
        });
      } else if (primary) {
        primary.vx = 0;
        primary.vy = 0;
        primary.facing = Math.atan2(state.referee.y - primary.y, state.referee.x - primary.x);
        triggerActorAnimation(primary.anim, 'foul_complain', 1.4, { force: true });
      }

      const midX = offenderX + refApproachSide * 1.0;
      const midY = offenderY;
      startFocusX = midX;
      startFocusY = midY;
      endFocusX = offenderX + refApproachSide * 0.7;
      endFocusY = offenderY;
      startLookAngle = computeSafeLookAngle(midX, midY, -Math.PI * 0.52);
      endLookAngle = startLookAngle + (refApproachSide > 0 ? 0.28 : -0.28);
      startCamBack = 6.9;
      endCamBack = 4.6;
      startCamHeight = 2.35;
      endCamHeight = 1.82;

      const isExpulsion = opts.type !== 'yellow_card';
      card = {
        tag:
          opts.type === 'red_card'
            ? 'TARJETA ROJA DIRECTA'
            : opts.type === 'double_yellow_card'
            ? 'DOBLE AMARILLA · EXPULSIÓN'
            : 'TARJETA AMARILLA',
        accentColor: isExpulsion ? '#ef4444' : '#facc15',
        team,
        clubShortName: clubMeta.shortName,
        clubPrimary: clubMeta.primary,
        clubSecondary: clubMeta.secondary,
        title: primary?.player.name ?? 'Jugador',
        subtitle: isExpulsion
          ? `${clubMeta.shortName} · Expulsado (${opts.reasonText || 'Infracción grave'})`
          : `${clubMeta.shortName} · Amonestado (${opts.reasonText || 'Entrada imprudente'})`,
        playerNumber: primary?.player.number,
        minuteLabel,
        icon:
          opts.type === 'red_card'
            ? 'red_card'
            : opts.type === 'double_yellow_card'
            ? 'double_yellow'
            : 'yellow_card',
      };
      break;
    }

    case 'goal': {
      blocksSimulation = false; // Synchronized seamlessly with goal_celebration phase
      duration = 2.75;
      const scorerActor =
        primary ??
        state.actors.find(
          (a) => !a.sentOff && a.team === team && a.player.id === opts.goalScorer?.id
        ) ??
        null;
      const sx = scorerActor ? scorerActor.x : spotX;
      const sy = scorerActor ? scorerActor.y : spotY;
      startFocusX = sx;
      startFocusY = sy;
      endFocusX = clamp(sx + Math.cos(scorerActor?.facing ?? 0) * 3.5, 4, PITCH_W - 4);
      endFocusY = clamp(sy + Math.sin(scorerActor?.facing ?? 0) * 3.5, 4, PITCH_H - 4);
      startLookAngle = computeSafeLookAngle(sx, sy, team === 'home' ? -0.55 : Math.PI + 0.55);
      endLookAngle = startLookAngle + 0.55;
      startCamBack = 6.4;
      endCamBack = 4.7;
      startCamHeight = 2.2;
      endCamHeight = 1.72;

      const scorerPlayer = opts.goalScorer ?? scorerActor?.player;
      card = {
        tag: opts.isPenaltyGoal ? '¡GOL DE PENALTI!' : '¡GOOOL!',
        accentColor: '#facc15',
        team,
        clubShortName: clubMeta.shortName,
        clubPrimary: clubMeta.primary,
        clubSecondary: clubMeta.secondary,
        title: scorerPlayer?.name ?? clubMeta.shortName,
        subtitle: opts.goalAssisterName
          ? `Asistencia: ${opts.goalAssisterName} · ${state.homeClub.shortName} ${state.homeScore}-${state.awayScore} ${state.awayClub.shortName}`
          : `${state.homeClub.shortName} ${state.homeScore}-${state.awayScore} ${state.awayClub.shortName}`,
        playerNumber: scorerPlayer?.number,
        minuteLabel,
        icon: 'goal',
      };
      break;
    }

    case 'foul': {
      duration = 1.85 * onlineScale;
      savedRefereePos = {
        x: state.referee.x,
        y: state.referee.y,
        facing: state.referee.facing,
      };
      const approachDir = spotX > PITCH_W * 0.5 ? -1 : 1;
      state.referee.x = clamp(spotX + approachDir * 4.2, 3, PITCH_W - 3);
      state.referee.y = clamp(spotY + (spotY > PITCH_H * 0.5 ? -2.4 : 2.4), 3, PITCH_H - 3);
      state.referee.facing = Math.atan2(spotY - state.referee.y, spotX - state.referee.x);
      state.referee.gesture = 'point_foul';
      state.referee.gestureTimer = 1.9;

      if (primary && !primary.sentOff) {
        primary.facing = Math.atan2(state.referee.y - primary.y, state.referee.x - primary.x);
        triggerActorAnimation(primary.anim, 'foul_complain', 1.25, { force: true });
      }
      if (secondary && !secondary.sentOff) {
        triggerActorAnimation(secondary.anim, 'foul_get_up', 1.1, { force: true });
      }

      startFocusX = spotX;
      startFocusY = spotY;
      endFocusX = spotX + approachDir * 0.6;
      endFocusY = spotY;
      startLookAngle = computeSafeLookAngle(spotX, spotY, -Math.PI * 0.45);
      endLookAngle = startLookAngle + 0.22;
      startCamBack = 7.6;
      endCamBack = 5.6;
      startCamHeight = 2.55;
      endCamHeight = 2.05;

      card = {
        tag: 'FALTA SEÑALADA',
        accentColor: '#38bdf8',
        team,
        clubShortName: clubMeta.shortName,
        clubPrimary: clubMeta.primary,
        clubSecondary: clubMeta.secondary,
        title: primary?.player.name ?? 'Infracción',
        subtitle: opts.reasonText || `Falta cometida · ${clubMeta.shortName}`,
        playerNumber: primary?.player.number,
        minuteLabel,
        icon: 'foul',
      };
      break;
    }

    case 'penalty_prep': {
      duration = 2.05 * onlineScale;
      const isHomePen = team === 'home';
      const penX = isHomePen ? PITCH_W - 11.0 : 11.0;
      const penY = PITCH_H * 0.5;
      const gkX = isHomePen ? PITCH_W - 0.55 : 0.55;

      const taker =
        primary ??
        state.actors.find((a) => a.id === state.setPiece?.takerId && !a.sentOff) ??
        null;
      const oppGk = state.actors.find(
        (a) => a.team !== team && a.isGk && !a.sentOff
      );
      if (taker) {
        triggerActorAnimation(taker.anim, 'sp_penalty_prep', 2.0, { force: true });
      }
      if (oppGk) {
        triggerActorAnimation(oppGk.anim, 'gk_penalty_ready', 2.0, { force: true });
      }
      state.referee.x = isHomePen ? penX - 3.6 : penX + 3.6;
      state.referee.y = penY - 5.5;
      state.referee.facing = Math.atan2(penY - state.referee.y, penX - state.referee.x);
      state.referee.gesture = 'penalty_point';
      state.referee.gestureTimer = 1.6;

      // Sweeps from the penalty taker & ball across to the goalkeeper on the line
      startFocusX = penX + (isHomePen ? -1.4 : 1.4);
      startFocusY = penY;
      endFocusX = lerp(penX, gkX, 0.42);
      endFocusY = penY;
      startLookAngle = isHomePen ? -0.35 : Math.PI + 0.35;
      endLookAngle = isHomePen ? 0.14 : Math.PI - 0.14;
      startCamBack = 6.2;
      endCamBack = 7.4;
      startCamHeight = 2.05;
      endCamHeight = 2.35;

      futbolAudio.playNarratorTensionSting('penalty');

      card = {
        tag: 'PENALTI · PREPARACIÓN',
        accentColor: '#f59e0b',
        team,
        clubShortName: clubMeta.shortName,
        clubPrimary: clubMeta.primary,
        clubSecondary: clubMeta.secondary,
        title: taker?.player.name ?? 'Lanzador',
        subtitle: oppGk
          ? `Duelo desde los 11m vs ${oppGk.player.name}`
          : `Lanzamiento desde el punto de penalti`,
        playerNumber: taker?.player.number,
        minuteLabel,
        icon: 'penalty',
      };
      break;
    }

    case 'free_kick_prep': {
      duration = 1.9 * onlineScale;
      const isHomeFk = team === 'home';
      const atkGoalX = isHomeFk ? PITCH_W : 0;
      const aimAng = Math.atan2(PITCH_H * 0.5 - spotY, atkGoalX - spotX);
      const taker =
        primary ??
        state.actors.find((a) => a.id === state.setPiece?.takerId && !a.sentOff) ??
        null;
      const wallFirst = state.setPiece?.wallIds?.[0]
        ? state.actors.find((a) => a.id === state.setPiece!.wallIds[0])
        : null;

      if (taker) {
        triggerActorAnimation(taker.anim, 'sp_free_kick_prep', 1.9, { force: true });
      }
      if (state.setPiece?.wallIds) {
        for (const wid of state.setPiece.wallIds) {
          const wActor = state.actors.find((a) => a.id === wid && !a.sentOff);
          if (wActor) triggerActorAnimation(wActor.anim, 'sp_wall_stance', 1.9, { force: true });
        }
      }

      // Referee stands beside the defensive wall spraying foam / ordering distance
      if (wallFirst) {
        state.referee.x = clamp(wallFirst.x - Math.cos(aimAng) * 1.8, 3, PITCH_W - 3);
        state.referee.y = clamp(wallFirst.y + 2.6, 3, PITCH_H - 3);
        state.referee.facing = Math.atan2(wallFirst.y - state.referee.y, wallFirst.x - state.referee.x);
        state.referee.gesture = 'point_foul';
        state.referee.gestureTimer = 1.6;
      }

      // Sweep from wall formation back toward the kicker & ball
      startFocusX = wallFirst ? lerp(spotX, wallFirst.x, 0.72) : spotX;
      startFocusY = wallFirst ? lerp(spotY, wallFirst.y, 0.72) : spotY;
      endFocusX = spotX;
      endFocusY = spotY;
      startLookAngle = aimAng + (spotY > PITCH_H * 0.5 ? -0.45 : 0.45);
      endLookAngle = aimAng;
      startCamBack = 6.8;
      endCamBack = 6.9;
      startCamHeight = 2.15;
      endCamHeight = 2.55;

      futbolAudio.playNarratorTensionSting('free_kick');

      const distMeters = Math.round(Math.hypot(atkGoalX - spotX, PITCH_H * 0.5 - spotY));
      card = {
        tag: 'TIRO LIBRE DIRECTO',
        accentColor: '#38bdf8',
        team,
        clubShortName: clubMeta.shortName,
        clubPrimary: clubMeta.primary,
        clubSecondary: clubMeta.secondary,
        title: taker?.player.name ?? 'Lanzador',
        subtitle: `Distancia: ${distMeters} m · Barrera a 9,15 m`,
        playerNumber: taker?.player.number,
        minuteLabel,
        icon: 'free_kick',
      };
      break;
    }

    case 'injury': {
      duration = 3.05 * onlineScale;
      const vx = primary ? clamp(primary.x, 5, PITCH_W - 5) : spotX;
      const vy = primary ? clamp(primary.y, 5, PITCH_H - 5) : spotY;
      const nearTop = vy < PITCH_H * 0.5;
      const entryY = nearTop ? 0.5 : PITCH_H - 0.5;

      savedRefereePos = {
        x: state.referee.x,
        y: state.referee.y,
        facing: state.referee.facing,
      };
      state.referee.x = clamp(vx + (vx > PITCH_W * 0.5 ? -3.4 : 3.4), 3, PITCH_W - 3);
      state.referee.y = clamp(vy + (nearTop ? 2.4 : -2.4), 3, PITCH_H - 3);
      state.referee.facing = Math.atan2(vy - state.referee.y, vx - state.referee.x);
      state.referee.gesture = 'whistle';
      state.referee.gestureTimer = 1.4;

      const stillActive =
        primary !== null && state.actors.some((a) => a.id === primary.id && !a.sentOff);
      if (primary && stillActive) {
        primary.injuryDownTimer = Math.max(primary.injuryDownTimer, duration + 0.5);
        primary.vx = 0;
        primary.vy = 0;
        triggerActorAnimation(primary.anim, 'foul_fall_backward', duration, { force: true });
      } else if (primary) {
        extraActors.push({
          id: `injured-vis-${primary.id}`,
          kind: 'injured_player',
          x: vx,
          y: vy,
          vx: 0,
          vy: 0,
          facing: primary.facing,
          animPhase: primary.animPhase,
          kneeling: true,
          player: primary.player,
          club: primary.team === 'home' ? state.homeClub : state.awayClub,
          team: primary.team,
        });
      }

      // Spawn two animated medical staff jogging in from the nearest touchline
      extraActors.push(
        {
          id: 'medic-lead',
          kind: 'medic',
          x: clamp(vx - 1.2, 3, PITCH_W - 3),
          y: entryY,
          vx: 0,
          vy: 0,
          facing: nearTop ? Math.PI * 0.5 : -Math.PI * 0.5,
          animPhase: 0,
          kneeling: false,
          carryingBag: true,
        },
        {
          id: 'medic-assist',
          kind: 'medic',
          x: clamp(vx + 1.5, 3, PITCH_W - 3),
          y: nearTop ? entryY - 1.4 : entryY + 1.4,
          vx: 0,
          vy: 0,
          facing: nearTop ? Math.PI * 0.5 : -Math.PI * 0.5,
          animPhase: 1.5,
          kneeling: false,
          carryingStretcher: true,
        }
      );

      startFocusX = vx;
      startFocusY = vy;
      endFocusX = vx;
      endFocusY = vy;
      startLookAngle = computeSafeLookAngle(vx, vy, nearTop ? -Math.PI * 0.45 : Math.PI * 0.45);
      endLookAngle = startLookAngle + 0.28;
      startCamBack = 7.4;
      endCamBack = 4.9;
      startCamHeight = 2.45;
      endCamHeight = 1.85;

      futbolAudio.playMedicalAlert();

      card = {
        tag:
          opts.injurySeverity === 'grave'
            ? 'LESIÓN · ASISTENCIA MÉDICA URGENTE'
            : 'LESIÓN · ASISTENCIA MÉDICA',
        accentColor: '#f43f5e',
        team,
        clubShortName: clubMeta.shortName,
        clubPrimary: clubMeta.primary,
        clubSecondary: clubMeta.secondary,
        title: primary?.player.name ?? 'Jugador lesionado',
        subtitle: opts.injuryReason || 'El cuerpo médico ingresa al terreno de juego',
        playerNumber: primary?.player.number,
        minuteLabel,
        icon: 'injury',
      };
      break;
    }

    case 'substitution': {
      duration = 2.5 * onlineScale;
      const subClub = opts.subClub ?? clubMeta.club;
      const outP = opts.subOutPlayer;
      const inP = opts.subInPlayer;

      // Sideline technical area at midfield touchline (non-destructive: real match actors keep tactical positions!)
      const midX = PITCH_W * 0.5;
      const lineY = 1.1;

      extraActors.push(
        {
          id: 'fourth-official-sub',
          kind: 'fourth_official',
          x: midX,
          y: 0.15,
          vx: 0,
          vy: 0,
          facing: Math.PI * 0.5,
          animPhase: 0,
          boardOutNum: outP?.number ?? 0,
          boardInNum: inP?.number ?? 0,
        },
        {
          id: 'sub-out-visual',
          kind: 'sub_out_player',
          x: midX - 2.4,
          y: 6.2,
          vx: 0,
          vy: 0,
          facing: -Math.PI * 0.45,
          animPhase: 0,
          highFive: 0,
          player: outP,
          club: subClub,
          team: team === 'away' ? 'away' : 'home',
        },
        {
          id: 'sub-in-visual',
          kind: 'sub_in_player',
          x: midX + 1.4,
          y: 0.45,
          vx: 0,
          vy: 0,
          facing: Math.PI * 0.55,
          animPhase: 0.9,
          highFive: 0,
          player: inP,
          club: subClub,
          team: team === 'away' ? 'away' : 'home',
        }
      );

      // Camera looks from inside the pitch straight toward the midfield touchline technical area
      startFocusX = midX - 0.3;
      startFocusY = lineY + 1.4;
      endFocusX = midX + 0.3;
      endFocusY = lineY + 1.0;
      startLookAngle = -Math.PI * 0.56;
      endLookAngle = -Math.PI * 0.44;
      startCamBack = 6.2;
      endCamBack = 4.9;
      startCamHeight = 2.05;
      endCamHeight = 1.75;

      futbolAudio.playSubstitutionBoard();

      card = {
        tag: `SUSTITUCIÓN · ${subClub.shortName}`,
        accentColor: '#22c55e',
        team,
        clubShortName: subClub.shortName,
        clubPrimary: subClub.primaryColor,
        clubSecondary: subClub.secondaryColor,
        title: `Entra ${inP?.name ?? 'Suplente'}`,
        subtitle: `Sale #${outP?.number ?? ''} ${outP?.name ?? ''}`,
        playerNumber: inP?.number,
        secondaryNumber: outP?.number,
        minuteLabel,
        icon: 'substitution',
      };
      break;
    }

    case 'offside': {
      duration = 2.15 * onlineScale;
      const offX = clamp(opts.offsideX ?? spotX, 8, PITCH_W - 8);
      const offSide: 'top' | 'bottom' = opts.offsideSide ?? (spotY < PITCH_H * 0.5 ? 'top' : 'bottom');
      const linesmanY = offSide === 'top' ? -1.4 : PITCH_H + 1.4;

      state.assistantFlagTimer = Math.max(state.assistantFlagTimer, duration + 0.4);
      state.assistantFlagSide = offSide;
      state.offsideFlash = { x: offX, timer: duration + 0.5 };

      if (primary && !primary.sentOff) {
        triggerActorAnimation(primary.anim, 'foul_complain', 1.4, { force: true });
      }

      // First frame focuses tightly on the Assistant Referee raising the checkered flag on the touchline,
      // then glides inward along the virtual offside line toward the offside attacker!
      startFocusX = offX;
      startFocusY = offSide === 'top' ? 0.6 : PITCH_H - 0.6;
      endFocusX = offX;
      endFocusY = clamp(lerp(linesmanY, spotY, 0.36), 3.5, PITCH_H - 3.5);
      startLookAngle = offSide === 'top' ? -Math.PI * 0.52 : Math.PI * 0.52;
      endLookAngle = offSide === 'top' ? -Math.PI * 0.44 : Math.PI * 0.44;
      startCamBack = 5.4;
      endCamBack = 7.4;
      startCamHeight = 1.9;
      endCamHeight = 2.65;

      futbolAudio.playOffsideFlag();

      card = {
        tag: 'FUERA DE JUEGO',
        accentColor: '#38bdf8',
        team,
        clubShortName: clubMeta.shortName,
        clubPrimary: clubMeta.primary,
        clubSecondary: clubMeta.secondary,
        title: primary?.player.name ?? 'Posición antirreglamentaria',
        subtitle: `El asistente levanta la bandera · Libre indirecto`,
        playerNumber: primary?.player.number,
        minuteLabel,
        icon: 'offside',
      };
      break;
    }

    case 'fulltime': {
      blocksSimulation = false;
      duration = state.isOnlineMatch ? 2.4 : 3.8;
      const homeWins =
        state.shootout?.winner === 'home' ||
        (!state.shootout?.winner && state.homeScore > state.awayScore);
      const awayWins =
        state.shootout?.winner === 'away' ||
        (!state.shootout?.winner && state.awayScore > state.homeScore);
      const winTeam: TeamSide | null = homeWins ? 'home' : awayWins ? 'away' : null;
      const focusClub =
        winTeam === 'away' ? state.awayClub : state.homeClub;

      // Choreograph squad reactions across the pitch
      const gatherX = PITCH_W * 0.5;
      const gatherY = PITCH_H * 0.5;
      state.referee.x = gatherX;
      state.referee.y = gatherY - 5.2;
      state.referee.facing = Math.PI * 0.5;
      state.referee.gesture = 'whistle';
      state.referee.gestureTimer = 2.2;

      for (const act of state.actors) {
        if (act.sentOff) continue;
        act.vx = 0;
        act.vy = 0;
        if (winTeam && act.team === winTeam) {
          const actions: Array<'celeb_jump_arms' | 'celeb_point_crowd' | 'celeb_embrace' | 'celeb_run'> = [
            'celeb_jump_arms',
            'celeb_point_crowd',
            'celeb_embrace',
            'celeb_run',
          ];
          triggerActorAnimation(act.anim, actions[act.slotIndex % actions.length], 3.8, {
            force: true,
          });
        } else if (winTeam && act.team !== winTeam) {
          triggerActorAnimation(
            act.anim,
            act.slotIndex % 2 === 0 ? 'celeb_disappoint' : 'idle_hands_on_hips',
            3.8,
            { force: true }
          );
        } else {
          triggerActorAnimation(
            act.anim,
            act.slotIndex % 2 === 0 ? 'idle_hands_on_hips' : 'idle_look_around',
            3.8,
            { force: true }
          );
        }
      }

      // Focus on the winning team's nearest cluster or center pitch
      const heroActor =
        (winTeam
          ? state.actors.find((a) => !a.sentOff && a.team === winTeam && !a.isGk)
          : null) ?? state.actors.find((a) => !a.sentOff && !a.isGk);
      const hx = heroActor ? clamp(heroActor.x, 18, PITCH_W - 18) : gatherX;
      const hy = heroActor ? clamp(heroActor.y, 14, PITCH_H - 14) : gatherY;

      startFocusX = hx;
      startFocusY = hy;
      endFocusX = lerp(hx, gatherX, 0.35);
      endFocusY = lerp(hy, gatherY, 0.35);
      startLookAngle = -Math.PI * 0.55;
      endLookAngle = -Math.PI * 0.25;
      startCamBack = 10.2;
      endCamBack = 6.6;
      startCamHeight = 3.2;
      endCamHeight = 2.05;

      futbolAudio.playFulltimeFanfare(Boolean(winTeam));

      const resultSub = winTeam
        ? `¡Victoria de ${focusClub.name}!`
        : 'Empate al pitido final';

      card = {
        tag: state.shootout?.winner
          ? 'FINAL · TANDA DE PENALTIS'
          : state.period >= 3
          ? 'FINAL DE LA PRÓRROGA'
          : 'FINAL DEL PARTIDO',
        accentColor: winTeam ? '#facc15' : '#38bdf8',
        team: winTeam ?? 'neutral',
        clubShortName: focusClub.shortName,
        clubPrimary: focusClub.primaryColor,
        clubSecondary: focusClub.secondaryColor,
        title: `${state.homeClub.shortName}  ${state.homeScore} - ${state.awayScore}  ${state.awayClub.shortName}`,
        subtitle: resultSub,
        minuteLabel: state.period >= 3 ? "120'" : "90'",
        icon: 'fulltime',
      };
      break;
    }
  }

  const cin: MatchCinematicState = {
    id,
    type: opts.type,
    elapsed: 0,
    duration,
    skippableAfter: 0.35,
    focusX: startFocusX,
    focusY: startFocusY,
    startFocusX,
    startFocusY,
    endFocusX,
    endFocusY,
    startLookAngle,
    endLookAngle,
    startCamBack,
    endCamBack,
    startCamHeight,
    endCamHeight,
    letterboxWeight: 0,
    primaryActorId: primary?.id,
    secondaryActorId: secondary?.id,
    team,
    cardColor,
    offsideX: opts.offsideX,
    offsideSide: opts.offsideSide,
    spotX,
    spotY,
    extraActors,
    card,
    savedPositions,
    savedRefereePos,
    blocksSimulation,
    audioBeatFired: false,
    secondaryBeatFired: false,
    restoreSetPieceCamera: opts.restoreSetPieceCamera ?? false,
    followUpType: opts.followUpType ?? null,
  };

  state.cinematic = cin;
  futbolCameraSystem.transitionToCinematic(state, {
    focusX: startFocusX,
    focusY: startFocusY,
    lookAngle: startLookAngle,
    camBack: startCamBack,
    camHeight: startCamHeight,
  });

  return cin;
}

/**
 * Restores the appropriate post-cinematic camera (set-piece camera or normal play camera)
 * and restores any temporarily shifted choreography poses without altering match state.
 */
function finishMatchCinematic(
  state: MatchRuntimeState,
  cin: MatchCinematicState,
  wasSkipped: boolean
): void {
  // Restore any non-sent-off actors whose choreography pose temporarily moved
  for (const saved of cin.savedPositions) {
    const act = state.actors.find((a) => a.id === saved.id && !a.sentOff);
    if (act) {
      act.x = saved.x;
      act.y = saved.y;
      act.facing = saved.facing;
      act.vx = 0;
      act.vy = 0;
    }
  }

  state.cinematic = null;

  if (cin.type === 'fulltime') {
    state.fulltimeCinematicDone = true;
    return;
  }

  if (cin.type === 'goal') {
    return;
  }

  // Optional follow-up cinematic (e.g., Card -> Penalty Prep) when not manually skipped
  if (!wasSkipped && cin.followUpType && state.phase === 'set_piece' && state.setPiece) {
    const taker =
      state.actors.find((a) => a.id === state.setPiece!.takerId && !a.sentOff) ?? null;
    startMatchCinematic(state, {
      type: cin.followUpType,
      team: state.setPiece.team,
      primaryActor: taker,
      spotX: state.setPiece.x,
      spotY: state.setPiece.y,
      restoreSetPieceCamera: true,
    });
    return;
  }

  // Hand off smoothly to interactive set-piece camera or preferred gameplay camera
  if (cin.restoreSetPieceCamera && state.phase === 'set_piece' && state.setPiece) {
    const sp = state.setPiece;
    const atkGoalX = sp.team === 'home' ? PITCH_W : 0;
    const taker = state.actors.find((a) => a.id === sp.takerId);
    if (sp.kind === 'penalty') {
      const oppGk = state.actors.find((a) => a.team !== sp.team && a.isGk && !a.sentOff);
      if (sp.team === 'away' && !state.coachAutoMode && oppGk) {
        futbolCameraSystem.transitionToGoalkeeper(state, {
          gkX: oppGk.x,
          spotX: sp.x,
        });
      } else {
        futbolCameraSystem.transitionToBehindBall(state, {
          mode: 'penalty',
          spotX: sp.x,
          spotY: sp.y,
          goalX: atkGoalX,
          preferredFoot: taker?.player.preferredFoot,
        });
      }
      return;
    }
    if (sp.kind === 'free_kick_direct' || sp.kind === 'free_kick_indirect') {
      futbolCameraSystem.transitionToBehindBall(state, {
        mode: 'free_kick',
        spotX: sp.x,
        spotY: sp.y,
        goalX: atkGoalX,
        preferredFoot: taker?.player.preferredFoot,
      });
      return;
    }
  }

  if (state.preferredPlayCamera === 'pro_3d') {
    const ctrl =
      state.actors.find((a) => a.id === state.controlledId && !a.sentOff) ??
      state.actors.find((a) => a.team === 'home' && !a.sentOff);
    futbolCameraSystem.transitionToPro3D(
      state,
      clamp((ctrl?.x ?? state.ball.x) + 1.6, 3.0, PITCH_W - 6.5),
      clamp(ctrl?.y ?? state.ball.y, 5.5, PITCH_H - 5.5)
    );
  } else {
    futbolCameraSystem.transitionToBroadcast(state);
  }
}

export function skipMatchCinematic(state: MatchRuntimeState): boolean {
  const cin = state.cinematic;
  if (!cin) return false;
  if (cin.elapsed < cin.skippableAfter && cin.type !== 'fulltime') return false;
  finishMatchCinematic(state, cin, true);
  return true;
}

/**
 * Advances active match-event cinematic choreography, camera motion, character animations,
 * and extra actors (medics, 4th official, substitution players, expelled player).
 * Returns true if the cinematic is actively blocking normal match simulation for this frame.
 */
export function stepMatchCinematic(state: MatchRuntimeState, dt: number): boolean {
  const cin = state.cinematic;
  if (!cin) return false;

  cin.elapsed += dt;
  const progress = clamp(cin.elapsed / Math.max(0.1, cin.duration), 0, 1);
  const eased = smoothstep(progress);

  // Smooth letterbox bar fade in / fade out
  const fadeIn = clamp(cin.elapsed / 0.25, 0, 1);
  const fadeOut = clamp((cin.duration - cin.elapsed) / 0.25, 0, 1);
  cin.letterboxWeight =
    cin.type === 'fulltime' ? fadeIn : Math.min(fadeIn, fadeOut);

  // Per-event real character choreography
  switch (cin.type) {
    case 'yellow_card':
    case 'red_card':
    case 'double_yellow_card': {
      const expelledVis = cin.extraActors.find((e) => e.kind === 'expelled_player');
      const offender =
        expelledVis ??
        state.actors.find((a) => a.id === cin.primaryActorId && !a.sentOff) ??
        null;

      const ox = offender ? offender.x : cin.spotX ?? PITCH_W * 0.5;
      const oy = offender ? offender.y : cin.spotY ?? PITCH_H * 0.5;

      // Phase 1 (0..32%): Referee jogs up to face the offending player
      if (progress < 0.34) {
        const stopDir = state.referee.x >= ox ? 1 : -1;
        const targetRefX = clamp(ox + stopDir * 1.85, 2.5, PITCH_W - 2.5);
        const targetRefY = clamp(oy + (oy > PITCH_H * 0.5 ? -0.45 : 0.45), 2.5, PITCH_H - 2.5);
        moveToward(state.referee, targetRefX, targetRefY, 6.8, dt, 0.2);
        state.referee.facing = Math.atan2(oy - state.referee.y, ox - state.referee.x);
      } else {
        state.referee.vx = 0;
        state.referee.vy = 0;
        state.referee.facing = Math.atan2(oy - state.referee.y, ox - state.referee.x);

        // Phase 2 (34%+): Referee brandishes the card high!
        if (!cin.audioBeatFired) {
          cin.audioBeatFired = true;
          state.referee.gesture = 'card';
          state.referee.gestureTimer = 2.0;
          state.referee.cardTimer = 2.0;
          state.referee.cardColor = cin.cardColor ?? 'yellow';
          futbolAudio.playCardSting(cin.cardColor ?? 'yellow');
          if (!expelledVis && offender && 'anim' in offender) {
            triggerActorAnimation(offender.anim, 'foul_complain', 1.4, { force: true });
          }
        }

        // Phase 3 (66%+): On red / double yellow, expelled player trudges off toward touchline
        if (expelledVis && progress >= 0.62) {
          if (!cin.secondaryBeatFired) {
            cin.secondaryBeatFired = true;
            state.referee.gesture = 'point_foul';
            state.referee.gestureTimer = 1.2;
            expelledVis.headDown = true;
          }
          const exitY = oy < PITCH_H * 0.5 ? 0.5 : PITCH_H - 0.5;
          moveToward(expelledVis, expelledVis.x + 1.2, exitY, 3.2, dt, 0.4);
        }
      }

      // Dynamic midpoint focus tracks referee + offending player smoothly
      cin.focusX = lerp(cin.startFocusX, (ox + state.referee.x) * 0.5, eased);
      cin.focusY = lerp(cin.startFocusY, (oy + state.referee.y) * 0.5, eased);
      break;
    }

    case 'foul': {
      const sx = cin.spotX ?? cin.startFocusX;
      const sy = cin.spotY ?? cin.startFocusY;
      const targetRefX = clamp(sx + (state.referee.x >= sx ? 2.2 : -2.2), 3, PITCH_W - 3);
      const targetRefY = clamp(sy + (sy > PITCH_H * 0.5 ? -1.4 : 1.4), 3, PITCH_H - 3);
      moveToward(state.referee, targetRefX, targetRefY, 6.2, dt, 0.25);
      state.referee.facing = Math.atan2(sy - state.referee.y, sx - state.referee.x);
      cin.focusX = lerp(cin.startFocusX, cin.endFocusX, eased);
      cin.focusY = lerp(cin.startFocusY, cin.endFocusY, eased);
      break;
    }

    case 'injury': {
      const victim =
        state.actors.find((a) => a.id === cin.primaryActorId && !a.sentOff) ?? null;
      const vx = victim ? victim.x : cin.spotX ?? PITCH_W * 0.5;
      const vy = victim ? victim.y : cin.spotY ?? PITCH_H * 0.5;

      // Referee jogs up and waves medical staff in
      const refTargetX = clamp(vx + (state.referee.x >= vx ? 1.9 : -1.9), 3, PITCH_W - 3);
      const refTargetY = clamp(vy + (vy > PITCH_H * 0.5 ? -1.2 : 1.2), 3, PITCH_H - 3);
      moveToward(state.referee, refTargetX, refTargetY, 6.5, dt, 0.25);
      state.referee.facing = Math.atan2(vy - state.referee.y, vx - state.referee.x);
      if (progress > 0.25 && progress < 0.65) {
        state.referee.gesture = 'point_foul';
        state.referee.gestureTimer = 0.6;
      }

      // Medical staff sprint in from the touchline and kneel beside the injured player!
      const medicLead = cin.extraActors.find((e) => e.id === 'medic-lead');
      const medicAssist = cin.extraActors.find((e) => e.id === 'medic-assist');
      if (medicLead) {
        const arrived = moveToward(medicLead, vx - 1.05, vy + 0.55, 11.5, dt, 0.35);
        if (arrived) {
          medicLead.kneeling = true;
          medicLead.facing = Math.atan2(vy - medicLead.y, vx - medicLead.x);
        }
      }
      if (medicAssist) {
        const arrived = moveToward(medicAssist, vx + 1.15, vy + 0.65, 10.8, dt, 0.35);
        if (arrived) {
          medicAssist.kneeling = true;
          medicAssist.facing = Math.atan2(vy - medicAssist.y, vx - medicAssist.x);
        }
      }

      cin.focusX = vx;
      cin.focusY = vy;
      break;
    }

    case 'substitution': {
      const midX = PITCH_W * 0.5;
      const outVis = cin.extraActors.find((e) => e.kind === 'sub_out_player');
      const inVis = cin.extraActors.find((e) => e.kind === 'sub_in_player');
      const fourth = cin.extraActors.find((e) => e.kind === 'fourth_official');

      if (fourth) {
        fourth.facing = Math.PI * 0.5;
        fourth.animPhase += dt * 1.2;
      }

      // Outgoing player jogs toward the touchline, exchanges high-five around t=0.48, then leaves
      if (outVis) {
        if (progress < 0.52) {
          moveToward(outVis, midX - 0.55, 1.35, 5.2, dt, 0.2);
          outVis.highFive = progress > 0.36 ? 1 : 0;
        } else {
          outVis.highFive = progress < 0.62 ? 1 : 0;
          moveToward(outVis, midX - 2.6, -0.5, 4.4, dt, 0.2);
        }
      }

      // Incoming player steps up to touchline, claps outgoing teammate, then sprints onto pitch!
      if (inVis) {
        if (progress < 0.45) {
          moveToward(inVis, midX + 0.55, 1.35, 3.8, dt, 0.18);
          inVis.highFive = progress > 0.36 ? 1 : 0;
        } else {
          inVis.highFive = progress < 0.58 ? 1 : 0;
          moveToward(inVis, midX + 1.6, 8.8, 6.8, dt, 0.25);
        }
      }

      cin.focusX = lerp(cin.startFocusX, cin.endFocusX, eased);
      cin.focusY = lerp(cin.startFocusY, cin.endFocusY, eased);
      break;
    }

    case 'offside': {
      state.assistantFlagTimer = Math.max(state.assistantFlagTimer, 0.5);
      cin.focusX = lerp(cin.startFocusX, cin.endFocusX, eased);
      cin.focusY = lerp(cin.startFocusY, cin.endFocusY, eased);
      break;
    }

    case 'penalty_prep': {
      cin.focusX = lerp(cin.startFocusX, cin.endFocusX, eased);
      cin.focusY = lerp(cin.startFocusY, cin.endFocusY, eased);
      break;
    }

    case 'free_kick_prep': {
      // Subtle vanishing foam puff particles near the wall while referee positions it
      if (!cin.audioBeatFired && progress > 0.25 && state.setPiece?.wallIds?.[0]) {
        cin.audioBeatFired = true;
        const w = state.actors.find((a) => a.id === state.setPiece!.wallIds[0]);
        if (w) {
          for (let i = 0; i < 6; i++) {
            state.particles.push({
              x: w.x + (Math.random() - 0.5) * 1.4,
              y: w.y + (Math.random() - 0.5) * 1.4,
              z: 0.08,
              vx: (Math.random() - 0.5) * 1.2,
              vy: (Math.random() - 0.5) * 1.2,
              vz: 0.9,
              life: 0.45,
              maxLife: 0.45,
              color: '#f8fafc',
              size: 2.4,
            });
          }
        }
      }
      cin.focusX = lerp(cin.startFocusX, cin.endFocusX, eased);
      cin.focusY = lerp(cin.startFocusY, cin.endFocusY, eased);
      break;
    }

    case 'goal': {
      // Track live scorer position during celebration until replay camera takes over!
      const scorer = state.actors.find((a) => a.id === cin.primaryActorId && !a.sentOff);
      if (scorer && !state.replayActive) {
        cin.focusX += (scorer.x - cin.focusX) * Math.min(1, dt * 6);
        cin.focusY += (scorer.y - cin.focusY) * Math.min(1, dt * 6);
      }
      break;
    }

    case 'fulltime': {
      const homeWins =
        state.shootout?.winner === 'home' ||
        (!state.shootout?.winner && state.homeScore > state.awayScore);
      const awayWins =
        state.shootout?.winner === 'away' ||
        (!state.shootout?.winner && state.awayScore > state.homeScore);
      const winTeam: TeamSide | null = homeWins ? 'home' : awayWins ? 'away' : null;
      const winClub = winTeam === 'away' ? state.awayClub : state.homeClub;

      // Periodic stadium celebration confetti bursts for the winner
      if (winTeam && Math.random() < dt * 7.5) {
        state.particles.push({
          x: cin.focusX + (Math.random() - 0.5) * 16,
          y: cin.focusY + (Math.random() - 0.5) * 12,
          z: 3.5 + Math.random() * 2.5,
          vx: (Math.random() - 0.5) * 2.4,
          vy: (Math.random() - 0.5) * 2.4,
          vz: 0.5 + Math.random() * 1.5,
          life: 1.1,
          maxLife: 1.1,
          color: Math.random() < 0.5 ? winClub.primaryColor : '#facc15',
          size: 3.0,
        });
      }

      // Winning squad gently jogs together toward the focal celebration huddle
      if (winTeam) {
        for (const act of state.actors) {
          if (act.sentOff || act.team !== winTeam) continue;
          const d = Math.hypot(cin.focusX - act.x, cin.focusY - act.y);
          if (d > 2.4 && d < 28) {
            moveToward(act, cin.focusX, cin.focusY, 3.2, dt, 2.4);
          } else {
            act.vx = 0;
            act.vy = 0;
          }
        }
      }

      cin.focusX = lerp(cin.startFocusX, cin.endFocusX, eased);
      cin.focusY = lerp(cin.startFocusY, cin.endFocusY, eased);
      break;
    }
  }

  // Update cinematic camera rig (unless goal replay has taken over)
  if (!(cin.type === 'goal' && state.replayActive)) {
    const lookAngle = lerp(cin.startLookAngle, cin.endLookAngle, eased);
    const camBack = lerp(cin.startCamBack, cin.endCamBack, eased);
    const camHeight = lerp(cin.startCamHeight, cin.endCamHeight, eased);

    state.cameraSpotX = cin.focusX;
    state.cameraSpotY = cin.focusY;
    state.cameraGoalX = cin.focusX + Math.cos(lookAngle) * 14;
    state.cameraLookY = cin.focusY + Math.sin(lookAngle) * 14;
    state.cameraCinematicBack = camBack;
    state.cameraCinematicHeight = camHeight;
    state.cameraX = cin.focusX;
    state.cameraY = cin.focusY;
  }

  if (cin.elapsed >= cin.duration) {
    finishMatchCinematic(state, cin, false);
    return false;
  }

  return cin.blocksSimulation;
}
