export type AnimActionId =
  // 1. Player Idle
  | 'idle_stand'
  | 'idle_look_around'
  | 'idle_prepare_receive'
  | 'idle_wait_pass'
  | 'idle_hands_on_hips'
  | 'idle_celebrate_teammate'
  // 2. Movement (continuous locomotion + airborne/balance transitions)
  | 'move_walk'
  | 'move_jog'
  | 'move_run'
  | 'move_sprint'
  | 'move_dribble'
  | 'move_backpedal'
  | 'move_sidestep'
  | 'move_accel'
  | 'move_decel'
  | 'move_cut_turn'
  | 'move_stop'
  | 'move_jump'
  | 'move_land'
  | 'move_stumble_recover'
  // 3. Ball Control
  | 'ctrl_receive_ground'
  | 'ctrl_receive_high'
  | 'ctrl_first_touch'
  | 'ctrl_close_dribble'
  | 'ctrl_shield'
  | 'ctrl_turn_ball'
  | 'ctrl_trap_stop'
  | 'ctrl_lose_possession'
  // 4. Passing (left- & right-foot variations)
  | 'pass_short'
  | 'pass_long'
  | 'pass_through'
  | 'pass_one_touch'
  | 'pass_backheel'
  | 'pass_side_foot'
  | 'pass_lob'
  | 'pass_cross'
  | 'pass_first_time_cross'
  // 5. Shooting (Preparation -> Contact -> Follow-through)
  | 'shot_normal'
  | 'shot_power'
  | 'shot_placed'
  | 'shot_long'
  | 'shot_volley'
  | 'shot_half_volley'
  | 'shot_bicycle'
  | 'shot_header'
  | 'shot_chip'
  | 'shot_curved'
  | 'shot_weak_foot'
  // 6. Dribbling & Skills (synchronized with ball offsets)
  | 'skill_stepover'
  | 'skill_body_feint'
  | 'skill_drag_back'
  | 'skill_ball_roll'
  | 'skill_roulette'
  | 'skill_quick_turn'
  | 'skill_nutmeg'
  | 'skill_fake_shot'
  | 'skill_burst'
  // 7. Defensive
  | 'def_stance'
  | 'def_block_shot'
  | 'def_stand_tackle'
  | 'def_slide_tackle'
  | 'def_intercept'
  | 'def_jump_block'
  | 'def_shoulder_challenge'
  | 'def_recover'
  | 'def_fall_contact'
  | 'def_get_up'
  // 8. Goalkeeper (including high/low saves & penalty readiness)
  | 'gk_ready'
  | 'gk_lateral'
  | 'gk_prepare_shot'
  | 'gk_penalty_ready'
  | 'gk_dive_left'
  | 'gk_dive_right'
  | 'gk_dive_low_left'
  | 'gk_dive_low_right'
  | 'gk_dive_high_left'
  | 'gk_dive_high_right'
  | 'gk_dive_up'
  | 'gk_catch'
  | 'gk_parry'
  | 'gk_punch'
  | 'gk_close_save'
  | 'gk_one_on_one'
  | 'gk_collect'
  | 'gk_goal_kick'
  | 'gk_throw'
  | 'gk_celebrate_save'
  | 'gk_concede_react'
  // 9. Fouls & Physical Contact
  | 'foul_shoulder_hit'
  | 'foul_trip'
  | 'foul_lose_balance'
  | 'foul_fall_forward'
  | 'foul_fall_backward'
  | 'foul_slide_fall'
  | 'foul_get_up'
  | 'foul_react'
  | 'foul_complain'
  // 10. Set Pieces
  | 'sp_free_kick_prep'
  | 'sp_penalty_prep'
  | 'sp_corner_prep'
  | 'sp_corner_kick'
  | 'sp_throw_in_prep'
  | 'sp_throw_in'
  | 'sp_wall_stance'
  | 'sp_wall_jump'
  // 11. Celebrations & Disappointment
  | 'celeb_run'
  | 'celeb_knee_slide'
  | 'celeb_jump_arms'
  | 'celeb_point_crowd'
  | 'celeb_embrace'
  | 'celeb_group'
  | 'celeb_disappoint';

export type LocomotionId =
  | 'idle_stand'
  | 'idle_look_around'
  | 'idle_prepare_receive'
  | 'idle_wait_pass'
  | 'idle_hands_on_hips'
  | 'idle_celebrate_teammate'
  | 'move_walk'
  | 'move_jog'
  | 'move_run'
  | 'move_sprint'
  | 'move_dribble'
  | 'move_backpedal'
  | 'move_sidestep'
  | 'move_accel'
  | 'move_decel'
  | 'move_cut_turn'
  | 'move_stop'
  | 'ctrl_close_dribble'
  | 'ctrl_shield'
  | 'def_stance'
  | 'gk_ready'
  | 'gk_lateral'
  | 'gk_prepare_shot'
  | 'gk_penalty_ready'
  | 'sp_free_kick_prep'
  | 'sp_penalty_prep'
  | 'sp_corner_prep'
  | 'sp_throw_in_prep'
  | 'sp_wall_stance'
  | 'celeb_run'
  | 'celeb_group';

export type RefereeGestureId =
  | 'idle'
  | 'whistle'
  | 'point_foul'
  | 'advantage'
  | 'card'
  | 'goal_point'
  | 'penalty_point'
  | 'added_time';

export type SetPieceAnimKind =
  | 'kickoff'
  | 'free_kick_direct'
  | 'free_kick_indirect'
  | 'penalty'
  | 'corner'
  | 'throw_in'
  | 'goal_kick'
  | null;

export interface ActorAnimState {
  action: AnimActionId;
  prevAction: AnimActionId;
  /** Exact normalized progress (0..1) of prevAction captured at transition start for snap-free blending */
  prevActionProgress: number;
  actionTime: number;
  actionDuration: number;
  /** 0..1 cross-fade blend from prevAction to action */
  blend: number;
  /** Context-aware blend speed (higher for strikes/reflexes, smoother for locomotion) */
  blendSpeed: number;
  foot: 'right' | 'left';
  /** Micro-variation counter (0..3) preventing repetitive consecutive animations */
  variant: number;
  /** Alternating left/right dribble touch tracker for natural two-footed dribbling */
  dribbleTouchSide: number;
  locomotion: LocomotionId;
  prevVx: number;
  prevVy: number;
  prevFacing: number;
  accelSmooth: number;
  turnRateSmooth: number;
  stopTimer: number;
  idleVariant: 'stand' | 'look_around' | 'hands_hips';
  idleVariantTimer: number;
  headLookYaw: number;
  bodyLean: number;
  skillDir: number;
  skillCycle: number;
  /** Synchronized world-meter visual offset for ball during active dribbling skills & two-foot touches */
  ballSyncOffsetX: number;
  ballSyncOffsetY: number;
  ballSyncOffsetZ: number;
  /** Pending chained animation once current one finishes (e.g., fall -> get_up, jump -> land) */
  nextAction: AnimActionId | null;
  nextDuration: number;
  /** Inertially smoothed root & torso pose channels for buttery frame-to-frame motion */
  smoothRootY: number;
  smoothTilt: number;
  smoothCrouch: number;
  smoothTwist: number;
}

export interface AnimActorInput {
  id: string;
  isGk: boolean;
  slotIndex: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  stamina: number;
  animPhase: number;
  kickTimer: number;
  slideTimer: number;
  diveTimer: number;
  diveDir: number;
  stunTimer: number;
  hasBall: boolean;
  injured: boolean;
  injuryDownTimer: number;
  preferredFoot?: 'Der' | 'Izq';
  anim: ActorAnimState;
}

export interface AnimContextInfo {
  ballX: number;
  ballY: number;
  ballZ: number;
  ballVx: number;
  ballVy: number;
  ballOwnerId: string | null;
  ballLastTouchTeam: 'home' | 'away' | null;
  actorTeam: 'home' | 'away';
  isCelebrating: boolean;
  isPassTarget: boolean;
  nearestOppDist: number;
  nearestOppAngle: number;
  ballIncomingToActor: boolean;
  shotIncomingToGk: boolean;
  isSetPieceWall: boolean;
  setPieceKind: SetPieceAnimKind;
  isSetPieceTaker: boolean;
  isPenaltyGk: boolean;
}

export interface SolvedLegOffsets {
  kneeOffX: number;
  kneeOffY: number;
  footOffX: number;
  footOffY: number;
  bootPitch: number;
}

export interface SolvedArmOffsets {
  elbOffX: number;
  elbOffY: number;
  handOffX: number;
  handOffY: number;
}

export interface SolvedPlayerPose {
  /** Vertical lift/drop of entire character root in unscaled model units (+ up, - down) */
  rootLift: number;
  /** Overall body rotation in radians */
  bodyTilt: number;
  /** Torso & hip crouch drop (+ drops hips down) */
  crouchDrop: number;
  /** Horizontal shoulder/torso twist (-1..1) for athletic wind-up, shielding, feints, roulette */
  torsoTwist: number;
  /** Head horizontal scan yaw (-1..1) */
  headYaw: number;
  /** Head nod/tilt pitch (-1..1, + nods forward for header) */
  headPitch: number;
  /** Hip horizontal spacing multiplier (wider in GK ready / defensive stance) */
  hipSpread: number;
  /** Leg overrides blended seamlessly with stride */
  backLeg: SolvedLegOffsets;
  frontLeg: SolvedLegOffsets;
  /** Arm joint positions in model units relative to shoulder anchor */
  backArm: SolvedArmOffsets;
  frontArm: SolvedArmOffsets;
  /** True when GK or throw-in taker is visibly holding the ball in hands */
  ballInHands: boolean;
  /** Effective action driving pose */
  activeAction: AnimActionId;
  actionProgress: number;
}

export interface RefereePose {
  lean: number;
  stride: number;
  whistleArm: number; // 0..1
  pointArm: number; // 0..1
  penaltyPointArm: number; // 0..1
  addedTimeBoard: number; // 0..1
  advantageArms: number; // 0..1
  cardRaise: number; // 0..1
  headYaw: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep01(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

function angleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function createActorAnimState(slotIndex: number): ActorAnimState {
  return {
    action: 'idle_stand',
    prevAction: 'idle_stand',
    prevActionProgress: 0.5,
    actionTime: 0,
    actionDuration: 0,
    blend: 1,
    blendSpeed: 9.5,
    foot: 'right',
    variant: slotIndex % 4,
    dribbleTouchSide: slotIndex % 2 === 0 ? 1 : -1,
    locomotion: 'idle_stand',
    prevVx: 0,
    prevVy: 0,
    prevFacing: 0,
    accelSmooth: 0,
    turnRateSmooth: 0,
    stopTimer: 0,
    idleVariant: slotIndex % 3 === 0 ? 'look_around' : 'stand',
    idleVariantTimer: 1.5 + (slotIndex % 5) * 0.7,
    headLookYaw: 0,
    bodyLean: 0,
    skillDir: 1,
    skillCycle: slotIndex % 9,
    ballSyncOffsetX: 0,
    ballSyncOffsetY: 0,
    ballSyncOffsetZ: 0,
    nextAction: null,
    nextDuration: 0,
    smoothRootY: 0,
    smoothTilt: 0,
    smoothCrouch: 0,
    smoothTwist: 0,
  };
}

function getActionPriority(action: AnimActionId): number {
  if (
    action === 'foul_fall_forward' ||
    action === 'foul_fall_backward' ||
    action === 'foul_slide_fall' ||
    action === 'def_fall_contact'
  ) {
    return 96;
  }
  if (
    action === 'gk_dive_left' ||
    action === 'gk_dive_right' ||
    action === 'gk_dive_low_left' ||
    action === 'gk_dive_low_right' ||
    action === 'gk_dive_high_left' ||
    action === 'gk_dive_high_right' ||
    action === 'gk_dive_up' ||
    action === 'gk_one_on_one' ||
    action === 'gk_punch' ||
    action === 'gk_close_save'
  ) {
    return 93;
  }
  if (action === 'foul_get_up' || action === 'def_get_up') return 88;
  if (action.startsWith('celeb_')) return 86;
  if (action.startsWith('shot_')) return 84;
  if (action === 'sp_throw_in' || action === 'sp_corner_kick' || action === 'sp_wall_jump') {
    return 82;
  }
  if (
    action === 'def_slide_tackle' ||
    action === 'def_stand_tackle' ||
    action === 'def_block_shot' ||
    action === 'def_jump_block' ||
    action === 'def_intercept'
  ) {
    return 80;
  }
  if (
    action === 'gk_catch' ||
    action === 'gk_parry' ||
    action === 'gk_throw' ||
    action === 'gk_goal_kick' ||
    action === 'gk_collect' ||
    action === 'gk_celebrate_save' ||
    action === 'gk_concede_react'
  ) {
    return 78;
  }
  if (action.startsWith('skill_')) return 75;
  if (action.startsWith('pass_')) return 72;
  if (
    action.startsWith('foul_') ||
    action === 'def_shoulder_challenge' ||
    action === 'move_stumble_recover'
  ) {
    return 70;
  }
  if (action === 'move_jump' || action === 'move_land') return 64;
  if (action.startsWith('ctrl_')) return 60;
  if (action === 'def_recover') return 55;
  return 10;
}

function getTransitionBlendSpeed(action: AnimActionId): number {
  if (
    action.startsWith('gk_dive_') ||
    action === 'gk_close_save' ||
    action === 'gk_parry' ||
    action === 'gk_punch' ||
    action === 'pass_one_touch' ||
    action === 'shot_volley' ||
    action === 'shot_bicycle' ||
    action === 'def_block_shot'
  ) {
    return 15.5;
  }
  if (action.startsWith('shot_') || action.startsWith('pass_') || action.startsWith('skill_')) {
    return 12.5;
  }
  if (action.startsWith('foul_') || action.startsWith('celeb_') || action.startsWith('sp_')) {
    return 8.5;
  }
  return 9.2;
}

export function triggerActorAnimation(
  anim: ActorAnimState,
  action: AnimActionId,
  duration: number,
  opts?: {
    foot?: 'right' | 'left';
    skillDir?: number;
    force?: boolean;
    nextAction?: AnimActionId | null;
    nextDuration?: number;
    variant?: number;
  }
): void {
  const isPlayingTimed = anim.actionDuration > 0 && anim.actionTime < anim.actionDuration;
  if (isPlayingTimed && !opts?.force) {
    const curPri = getActionPriority(anim.action);
    const newPri = getActionPriority(action);
    if (newPri < curPri && anim.actionTime < anim.actionDuration * 0.72) {
      return;
    }
  }

  anim.prevAction = anim.action;
  anim.prevActionProgress =
    anim.actionDuration > 0 ? clamp(anim.actionTime / anim.actionDuration, 0, 1) : 0.5;
  anim.action = action;
  anim.actionTime = 0;
  anim.actionDuration = duration;
  anim.blend = 0;
  anim.blendSpeed = getTransitionBlendSpeed(action);
  anim.variant = opts?.variant !== undefined ? opts.variant : (anim.variant + 1) & 3;
  if (opts?.foot) anim.foot = opts.foot;
  if (opts?.skillDir !== undefined) anim.skillDir = opts.skillDir;

  // Automatic natural chaining if caller didn't override nextAction
  if (opts?.nextAction !== undefined) {
    anim.nextAction = opts.nextAction;
    anim.nextDuration = opts.nextDuration ?? 0;
  } else if (
    action === 'foul_fall_forward' ||
    action === 'foul_fall_backward' ||
    action === 'foul_slide_fall'
  ) {
    anim.nextAction = 'foul_get_up';
    anim.nextDuration = 0.46;
  } else if (action === 'def_fall_contact') {
    anim.nextAction = 'def_get_up';
    anim.nextDuration = 0.44;
  } else if (action === 'move_jump' || action === 'sp_wall_jump' || action === 'def_jump_block') {
    anim.nextAction = 'move_land';
    anim.nextDuration = 0.22;
  } else if (action.startsWith('gk_dive_')) {
    anim.nextAction = 'def_get_up';
    anim.nextDuration = 0.36;
  } else {
    anim.nextAction = null;
    anim.nextDuration = 0;
  }
}

export function pickSkillMoveAction(
  actor: AnimActorInput,
  moveX: number,
  moveY: number,
  nearestOppDist: number,
  isSprinting: boolean
): { action: AnimActionId; duration: number; burstSpeed: number; label: string } {
  const moveMag = Math.hypot(moveX, moveY);
  const inputAngle = moveMag > 0.25 ? Math.atan2(moveY, moveX) : actor.facing;
  const turnAmt = Math.abs(angleDiff(inputAngle, actor.facing));

  if (turnAmt > 2.15) {
    return { action: 'skill_drag_back', duration: 0.46, burstSpeed: 7.5, label: 'DRAG-BACK' };
  }
  if (turnAmt > 1.2) {
    return { action: 'skill_quick_turn', duration: 0.4, burstSpeed: 9.8, label: 'RECORTE' };
  }
  if (isSprinting && nearestOppDist > 3.6) {
    return { action: 'skill_burst', duration: 0.44, burstSpeed: 13.8, label: 'CAMBIO DE RITMO' };
  }

  const cycle = actor.anim.skillCycle % 8;
  actor.anim.skillCycle += 1;

  if (nearestOppDist < 3.2 && (cycle === 0 || cycle === 4)) {
    return { action: 'skill_nutmeg', duration: 0.44, burstSpeed: 11.4, label: 'CAÑO' };
  }
  switch (cycle) {
    case 0:
      return { action: 'skill_stepover', duration: 0.48, burstSpeed: 10.6, label: 'BICICLETA' };
    case 1:
      return { action: 'skill_body_feint', duration: 0.44, burstSpeed: 11.2, label: 'AMAGO' };
    case 2:
      return { action: 'skill_roulette', duration: 0.56, burstSpeed: 10.2, label: 'RULETA' };
    case 3:
      return { action: 'skill_ball_roll', duration: 0.42, burstSpeed: 9.8, label: 'PISADA' };
    case 4:
      return { action: 'skill_fake_shot', duration: 0.5, burstSpeed: 10.4, label: 'AMAGO DE TIRO' };
    case 5:
      return { action: 'skill_drag_back', duration: 0.46, burstSpeed: 9.6, label: 'DRAG-BACK' };
    case 6:
      return { action: 'skill_stepover', duration: 0.46, burstSpeed: 11.0, label: 'BICICLETA' };
    default:
      return { action: 'skill_quick_turn', duration: 0.42, burstSpeed: 11.2, label: 'RECORTE' };
  }
}

export function choosePassAnimation(params: {
  passer: AnimActorInput;
  dx: number;
  dy: number;
  distMeters: number;
  throughBall: boolean;
  lofted: boolean;
  isOneTouch: boolean;
  inFinalThirdWide: boolean;
  origin: string;
}): { action: AnimActionId; duration: number; foot: 'right' | 'left' } {
  const { passer, dx, dy, distMeters, throughBall, lofted, isOneTouch, inFinalThirdWide, origin } = params;
  const passAngle = Math.atan2(dy, dx);
  const relAng = angleDiff(passAngle, passer.facing);
  const absRel = Math.abs(relAng);

  // Authentic left/right foot selection based on body-to-target geometry & preferred foot
  const prefRight = passer.preferredFoot !== 'Izq';
  const foot: 'right' | 'left' =
    absRel > 0.3 ? (relAng > 0 ? 'left' : 'right') : prefRight ? 'right' : 'left';

  if (origin === 'throw_in') {
    return { action: 'sp_throw_in', duration: 0.54, foot };
  }
  if (origin === 'corner') {
    return { action: 'sp_corner_kick', duration: 0.58, foot };
  }

  if (passer.isGk) {
    if (origin === 'goal_kick') {
      return { action: 'gk_goal_kick', duration: 0.54, foot };
    }
    if (!lofted && distMeters < 24) {
      return { action: 'gk_throw', duration: 0.5, foot };
    }
    return { action: 'gk_goal_kick', duration: 0.52, foot };
  }

  if (absRel > 2.25 && distMeters < 16) {
    return { action: 'pass_backheel', duration: 0.44, foot };
  }
  if (inFinalThirdWide && lofted) {
    return {
      action: isOneTouch ? 'pass_first_time_cross' : 'pass_cross',
      duration: isOneTouch ? 0.44 : 0.54,
      foot,
    };
  }
  if (lofted) {
    return { action: 'pass_lob', duration: 0.48, foot };
  }
  if (throughBall) {
    return { action: 'pass_through', duration: 0.44, foot };
  }
  if (isOneTouch) {
    return { action: 'pass_one_touch', duration: 0.34, foot };
  }
  if (distMeters > 20) {
    return { action: 'pass_long', duration: 0.48, foot };
  }
  if (absRel > 0.42) {
    return { action: 'pass_side_foot', duration: 0.38, foot };
  }
  return { action: 'pass_short', duration: 0.36, foot };
}

export function chooseShotAnimation(params: {
  shooter: AnimActorInput;
  power: number;
  distMeters: number;
  ballZ: number;
  driven: boolean;
  hasCurve: boolean;
  isHeader?: boolean;
  aimYOffset: number;
  origin: string;
}): { action: AnimActionId; duration: number; foot: 'right' | 'left' } {
  const { shooter, power, distMeters, ballZ, driven, hasCurve, isHeader, aimYOffset, origin } = params;
  const prefRight = shooter.preferredFoot !== 'Izq';
  const weakFootTriggered =
    origin === 'open' &&
    ((prefRight && aimYOffset < -0.58) || (!prefRight && aimYOffset > 0.58)) &&
    ballZ < 0.45;
  const foot: 'right' | 'left' = weakFootTriggered
    ? prefRight
      ? 'left'
      : 'right'
    : prefRight
    ? 'right'
    : 'left';

  if (isHeader) {
    return { action: 'shot_header', duration: 0.56, foot };
  }
  if (ballZ > 1.05 && distMeters < 18 && power > 0.6) {
    return { action: 'shot_bicycle', duration: 0.74, foot };
  }
  if (ballZ > 0.62) {
    return { action: 'shot_volley', duration: 0.58, foot };
  }
  if (ballZ > 0.22) {
    return { action: 'shot_half_volley', duration: 0.48, foot };
  }
  if (power < 0.48 && !driven && distMeters < 20 && origin === 'open') {
    return { action: 'shot_chip', duration: 0.46, foot };
  }
  if (weakFootTriggered) {
    return { action: 'shot_weak_foot', duration: 0.5, foot };
  }
  if (hasCurve || origin === 'free_kick_direct') {
    return { action: 'shot_curved', duration: 0.56, foot };
  }
  if (distMeters > 23) {
    return { action: 'shot_long', duration: 0.58, foot };
  }
  if (power > 0.76 || driven) {
    return { action: 'shot_power', duration: 0.56, foot };
  }
  if (Math.abs(aimYOffset) > 0.45) {
    return { action: 'shot_placed', duration: 0.5, foot };
  }
  return { action: 'shot_normal', duration: 0.48, foot };
}

/**
 * Selects a varied, non-repetitive celebration animation for the goalscorer or teammates.
 */
export function pickGoalCelebrationAction(
  isScorer: boolean,
  slotIndex: number,
  goalCount: number,
  distToScorer: number
): AnimActionId {
  if (isScorer) {
    const pick = (slotIndex + goalCount * 3) % 4;
    if (pick === 0) return 'celeb_knee_slide';
    if (pick === 1) return 'celeb_point_crowd';
    if (pick === 2) return 'celeb_jump_arms';
    return 'celeb_run';
  }
  if (distToScorer < 5.5) {
    return 'celeb_embrace';
  }
  const matePick = (slotIndex + goalCount) % 3;
  if (matePick === 0) return 'celeb_group';
  if (matePick === 1) return 'celeb_jump_arms';
  return 'celeb_run';
}

/**
 * Updates per-frame animation timers, organized state machine locomotion classification,
 * acceleration/deceleration/turn detection, two-footed ball sync, and set-piece states.
 * Zero allocations per tick for locked 60 FPS on mobile.
 */
export function updateActorAnimation(
  actor: AnimActorInput,
  ctx: AnimContextInfo,
  dt: number
): void {
  const anim = actor.anim;
  const speed = Math.hypot(actor.vx, actor.vy);
  const prevSpeed = Math.hypot(anim.prevVx, anim.prevVy);
  const rawAccel = (speed - prevSpeed) / Math.max(0.008, dt);
  anim.accelSmooth += (clamp(rawAccel, -24, 24) - anim.accelSmooth) * Math.min(1, dt * 8.5);

  const dFacing = angleDiff(actor.facing, anim.prevFacing);
  const rawTurn = dFacing / Math.max(0.008, dt);
  anim.turnRateSmooth += (clamp(rawTurn, -9, 9) - anim.turnRateSmooth) * Math.min(1, dt * 9.2);

  if (prevSpeed > 2.8 && speed < 0.95) {
    anim.stopTimer = 0.3;
    // If carrying the ball and coming to a sudden halt -> crisp sole trap-stop!
    if (actor.hasBall && anim.actionDuration <= 0) {
      triggerActorAnimation(anim, 'ctrl_trap_stop', 0.28, {
        foot: actor.preferredFoot === 'Izq' ? 'left' : 'right',
      });
    }
  } else if (anim.stopTimer > 0) {
    anim.stopTimer = Math.max(0, anim.stopTimer - dt);
  }

  // Advance smooth cross-fade blend
  if (anim.blend < 1) {
    anim.blend = Math.min(1, anim.blend + dt * anim.blendSpeed);
  }

  // Advance timed action & chain next action (e.g. fall -> get_up, jump -> land, dive -> get_up)
  if (anim.actionDuration > 0) {
    anim.actionTime += dt;
    if (anim.actionTime >= anim.actionDuration) {
      if (anim.nextAction) {
        const na = anim.nextAction;
        const nd = anim.nextDuration;
        anim.nextAction = null;
        anim.nextDuration = 0;
        triggerActorAnimation(anim, na, nd, { force: true, nextAction: null });
      } else {
        anim.prevAction = anim.action;
        anim.prevActionProgress = 1.0;
        anim.actionDuration = 0;
        anim.actionTime = 0;
        anim.blend = 0.2;
        anim.blendSpeed = 9.0;
      }
    }
  }

  // Idle variant cycling (standing -> looking around -> hands on hips when fatigued)
  anim.idleVariantTimer -= dt;
  if (anim.idleVariantTimer <= 0) {
    anim.idleVariantTimer = 2.0 + ((actor.slotIndex * 17 + Math.floor(actor.x * 13)) % 24) * 0.12;
    if (actor.stamina < 44) {
      anim.idleVariant = 'hands_hips';
    } else if (anim.idleVariant === 'stand') {
      anim.idleVariant = 'look_around';
    } else {
      anim.idleVariant = 'stand';
    }
  }

  // Continuous locomotion state machine
  const moveAng = speed > 0.35 ? Math.atan2(actor.vy, actor.vx) : actor.facing;
  const moveVsFacing = Math.abs(angleDiff(moveAng, actor.facing));
  const isMovingBack = speed > 0.6 && moveVsFacing > 2.05;
  const isMovingSide = speed > 0.6 && moveVsFacing >= 0.92 && moveVsFacing <= 2.05;

  let loco: LocomotionId = 'idle_stand';

  if (ctx.isCelebrating) {
    loco = speed > 2.2 ? 'celeb_run' : 'celeb_group';
  } else if (ctx.isSetPieceTaker && ctx.setPieceKind !== null) {
    if (ctx.setPieceKind === 'throw_in') loco = 'sp_throw_in_prep';
    else if (ctx.setPieceKind === 'penalty') loco = 'sp_penalty_prep';
    else if (ctx.setPieceKind === 'corner') loco = 'sp_corner_prep';
    else if (ctx.setPieceKind === 'free_kick_direct' || ctx.setPieceKind === 'free_kick_indirect') {
      loco = 'sp_free_kick_prep';
    } else {
      loco = actor.isGk ? 'gk_ready' : 'idle_stand';
    }
  } else if (ctx.isSetPieceWall) {
    loco = 'sp_wall_stance';
  } else if (ctx.isPenaltyGk && actor.isGk) {
    loco = 'gk_penalty_ready';
  } else if (actor.isGk) {
    if (ctx.shotIncomingToGk) {
      loco = 'gk_prepare_shot';
    } else if (speed > 0.7 && isMovingSide) {
      loco = 'gk_lateral';
    } else if (speed > 4.2) {
      loco = 'move_run';
    } else if (speed > 1.1) {
      loco = 'gk_lateral';
    } else {
      loco = 'gk_ready';
    }
  } else if (speed < 0.55) {
    if (anim.stopTimer > 0) {
      loco = 'move_stop';
    } else if (ctx.ballIncomingToActor) {
      loco = 'idle_prepare_receive';
    } else if (ctx.isPassTarget && !actor.hasBall) {
      loco = 'idle_wait_pass';
    } else if (
      !actor.hasBall &&
      ctx.ballOwnerId !== null &&
      ctx.ballLastTouchTeam !== ctx.actorTeam &&
      ctx.nearestOppDist < 6.8
    ) {
      loco = 'def_stance';
    } else if (actor.hasBall && ctx.nearestOppDist < 2.95) {
      loco = 'ctrl_shield';
    } else if (anim.idleVariant === 'hands_hips' && actor.stamina < 46) {
      loco = 'idle_hands_on_hips';
    } else if (anim.idleVariant === 'look_around') {
      loco = 'idle_look_around';
    } else {
      loco = 'idle_stand';
    }
  } else {
    // Moving states (prioritizing natural dribbling, cuts, accel/decel, sprint)
    if (actor.hasBall) {
      if (ctx.nearestOppDist < 2.55 && speed < 4.8) {
        loco = 'ctrl_shield';
      } else if (Math.abs(anim.turnRateSmooth) > 3.1 && speed > 2.8) {
        loco = 'move_cut_turn';
      } else if (anim.accelSmooth > 6.2 && speed > 4.4) {
        loco = 'move_accel';
      } else if (anim.accelSmooth < -6.2 && speed > 2.4) {
        loco = 'move_decel';
      } else if (speed < 4.5) {
        loco = 'ctrl_close_dribble';
      } else if (speed > 8.6) {
        loco = 'move_sprint';
      } else {
        loco = 'move_dribble';
      }
    } else if (isMovingBack) {
      loco = 'move_backpedal';
    } else if (isMovingSide) {
      loco = 'move_sidestep';
    } else if (Math.abs(anim.turnRateSmooth) > 3.2 && speed > 3.2) {
      loco = 'move_cut_turn';
    } else if (anim.accelSmooth > 6.6 && speed > 4.0) {
      loco = 'move_accel';
    } else if (anim.accelSmooth < -6.6 && speed > 2.4) {
      loco = 'move_decel';
    } else if (speed < 2.2) {
      loco = 'move_walk';
    } else if (speed < 5.0) {
      loco = 'move_jog';
    } else if (speed < 8.6) {
      loco = 'move_run';
    } else {
      loco = 'move_sprint';
    }
  }

  anim.locomotion = loco;
  if (anim.actionDuration <= 0 && anim.action !== loco) {
    anim.prevAction = anim.action;
    anim.prevActionProgress = 0.5;
    anim.action = loco;
    anim.blend = 0;
    anim.blendSpeed = getTransitionBlendSpeed(loco);
  }

  // Synchronized micro-ball movement offsets during active dribbling skills & two-footed running touches!
  const fwdX = Math.cos(actor.facing);
  const fwdY = Math.sin(actor.facing);
  const rightX = -fwdY;
  const rightY = fwdX;

  if (anim.actionDuration > 0 && anim.action.startsWith('skill_') && actor.hasBall) {
    const p = clamp(anim.actionTime / Math.max(0.01, anim.actionDuration), 0, 1);
    const sd = anim.skillDir;

    if (anim.action === 'skill_ball_roll') {
      const lat = Math.sin(p * Math.PI) * 0.62 * sd;
      anim.ballSyncOffsetX = rightX * lat;
      anim.ballSyncOffsetY = rightY * lat;
      anim.ballSyncOffsetZ = Math.sin(p * Math.PI) * 0.04;
    } else if (anim.action === 'skill_drag_back') {
      const pull = -Math.sin(p * Math.PI) * 0.68;
      const lat = Math.sin(p * Math.PI) * 0.34 * sd;
      anim.ballSyncOffsetX = fwdX * pull + rightX * lat;
      anim.ballSyncOffsetY = fwdY * pull + rightY * lat;
      anim.ballSyncOffsetZ = 0;
    } else if (anim.action === 'skill_roulette') {
      const ang = p * Math.PI * 2 * sd;
      anim.ballSyncOffsetX = (Math.cos(ang) - 1) * 0.36 * fwdX + Math.sin(ang) * 0.44 * rightX;
      anim.ballSyncOffsetY = (Math.cos(ang) - 1) * 0.36 * fwdY + Math.sin(ang) * 0.44 * rightY;
      anim.ballSyncOffsetZ = 0;
    } else if (anim.action === 'skill_stepover' || anim.action === 'skill_body_feint') {
      const shift = (p < 0.52 ? -0.22 * Math.sin((p / 0.52) * Math.PI) : 0.48 * ((p - 0.52) / 0.48)) * sd;
      anim.ballSyncOffsetX = rightX * shift;
      anim.ballSyncOffsetY = rightY * shift;
      anim.ballSyncOffsetZ = 0;
    } else if (anim.action === 'skill_nutmeg' || anim.action === 'skill_burst') {
      const push = Math.sin(p * Math.PI) * 0.78;
      anim.ballSyncOffsetX = fwdX * push;
      anim.ballSyncOffsetY = fwdY * push;
      anim.ballSyncOffsetZ = 0;
    } else if (anim.action === 'skill_fake_shot') {
      const cut = p > 0.46 ? Math.sin(((p - 0.46) / 0.54) * Math.PI) * 0.56 * sd : 0;
      anim.ballSyncOffsetX = rightX * cut;
      anim.ballSyncOffsetY = rightY * cut;
      anim.ballSyncOffsetZ = 0;
    } else if (anim.action === 'skill_quick_turn') {
      const cut = Math.sin(p * Math.PI) * 0.45 * sd;
      anim.ballSyncOffsetX = rightX * cut - fwdX * 0.22 * Math.sin(p * Math.PI);
      anim.ballSyncOffsetY = rightY * cut - fwdY * 0.22 * Math.sin(p * Math.PI);
      anim.ballSyncOffsetZ = 0;
    } else {
      anim.ballSyncOffsetX = 0;
      anim.ballSyncOffsetY = 0;
      anim.ballSyncOffsetZ = 0;
    }
  } else if (actor.hasBall && !actor.isGk && speed > 1.2) {
    // Natural two-footed dribbling cadence synced directly to stride phase!
    const tapWave = Math.sin(actor.animPhase);
    anim.dribbleTouchSide = tapWave >= 0 ? 1 : -1;
    const tapForward = Math.max(0, Math.abs(tapWave) - 0.2) * (speed > 7.8 ? 0.34 : 0.18);
    const tapLat = tapWave * (loco === 'ctrl_close_dribble' ? 0.2 : 0.12);
    const targetOx = fwdX * tapForward + rightX * tapLat;
    const targetOy = fwdY * tapForward + rightY * tapLat;
    anim.ballSyncOffsetX += (targetOx - anim.ballSyncOffsetX) * Math.min(1, dt * 14);
    anim.ballSyncOffsetY += (targetOy - anim.ballSyncOffsetY) * Math.min(1, dt * 14);
    anim.ballSyncOffsetZ = 0;
  } else {
    anim.ballSyncOffsetX *= 0.72;
    anim.ballSyncOffsetY *= 0.72;
    anim.ballSyncOffsetZ = 0;
  }

  // Smooth head scan yaw (looking toward ball or scanning field in idle)
  const targetBallAng = angleDiff(Math.atan2(ctx.ballY - actor.y, ctx.ballX - actor.x), actor.facing);
  const desiredYaw =
    anim.action === 'idle_look_around'
      ? Math.sin(actor.slotIndex * 1.3 + anim.idleVariantTimer * 2.1) * 0.85
      : clamp(targetBallAng * 0.45, -0.78, 0.78);
  anim.headLookYaw += (desiredYaw - anim.headLookYaw) * Math.min(1, dt * 6.5);

  anim.prevVx = actor.vx;
  anim.prevVy = actor.vy;
  anim.prevFacing = actor.facing;
}

/**
 * Evaluates a single action pose in model space (unscaled units).
 */
function evalSinglePose(
  action: AnimActionId,
  p: number,
  actor: AnimActorInput,
  dirSign: number,
  screenDiveTilt: number,
  timeSec: number,
  shootCharge: number
): SolvedPlayerPose {
  const speed = Math.hypot(actor.vx, actor.vy);
  const strideSin = speed > 0.45 ? Math.sin(actor.animPhase) : 0;
  const footSign = actor.anim.foot === 'right' ? 1 : -1;
  const sd = actor.anim.skillDir;
  // Subtle deterministic variation multiplier (0.93..1.07) so repeated passes/shots feel human
  const varBias = 1 + ((actor.anim.variant - 1.5) * 0.045);

  // Authentic stride amplitude & heel-recovery knee lift across Walk -> Jog -> Run -> Sprint
  const strideAmp =
    action === 'move_walk'
      ? 0.44
      : action === 'move_jog'
      ? 0.7
      : action === 'move_run' || action === 'move_dribble'
      ? 0.98
      : action === 'move_sprint' || action === 'move_accel' || action === 'celeb_run'
      ? 1.28
      : action === 'ctrl_close_dribble'
      ? 0.62
      : action === 'move_backpedal'
      ? -0.64
      : action === 'move_sidestep' || action === 'gk_lateral'
      ? 0.5
      : speed > 0.45
      ? clamp(speed / 8.4, 0.35, 1.18)
      : 0;

  const kneeLiftAmp =
    action === 'move_sprint' || action === 'move_accel' || action === 'celeb_run'
      ? 4.0
      : action === 'move_run' || action === 'move_dribble'
      ? 2.85
      : action === 'move_jog'
      ? 1.9
      : action === 'move_walk'
      ? 0.95
      : 2.05;

  const makeStrideLeg = (phase: number, amp: number, liftA: number): SolvedLegOffsets => {
    const sw = Math.sin(phase) * amp;
    const backTuck = Math.max(0, -Math.sin(phase)) * Math.abs(amp);
    const kb = Math.max(0, -Math.cos(phase)) * Math.abs(amp) * 2.9;
    const lf =
      Math.max(0, Math.sin(phase + 0.45)) * liftA * Math.min(1.28, Math.abs(amp)) +
      backTuck * liftA * 0.45;
    return {
      kneeOffX: sw * 5.2 * dirSign,
      kneeOffY: -lf * 0.48,
      footOffX: (sw * 7.5 - kb * 0.74) * dirSign,
      footOffY: -lf,
      bootPitch: (sw * 0.3 - backTuck * 0.38) * dirSign,
    };
  };

  // True athletic flight bounce during fast running & sprinting
  const sprintBounce = speed > 6.2 ? Math.max(0, Math.abs(strideSin) - 0.32) * 1.3 : 0;
  let rootLift = sprintBounce;
  let bodyTilt = speed > 1.2 ? dirSign * Math.min(0.22, speed * 0.019) : 0;
  let crouchDrop = 0;
  let torsoTwist = strideSin * 0.2 * Math.min(1.18, Math.abs(strideAmp));
  let headYaw = actor.anim.headLookYaw;
  let headPitch = actor.hasBall ? 0.24 : 0;
  let hipSpread = 1.0;
  let ballInHands = false;

  const backLeg = makeStrideLeg(actor.animPhase + Math.PI, strideAmp, kneeLiftAmp);
  const frontLeg = makeStrideLeg(actor.animPhase, strideAmp, kneeLiftAmp);

  // Contra-lateral athletic arm pump (opposite arm drives forward with opposite leg)
  const armPump = Math.min(1.34, Math.abs(strideAmp));
  const isFastRun =
    action === 'move_sprint' || action === 'move_accel' || action === 'celeb_run' || speed > 8.2;
  const elbowBend = isFastRun ? 1.95 : 0.78;
  let backArm: SolvedArmOffsets = {
    elbOffX: -dirSign * (1.7 - strideSin * 3.2 * armPump),
    elbOffY: 4.8 - Math.abs(strideSin) * 0.9 * armPump - elbowBend * 0.42,
    handOffX: -dirSign * (0.4 - strideSin * 5.1 * armPump),
    handOffY: 9.2 - Math.max(0, strideSin) * 3.25 * armPump - elbowBend,
  };
  let frontArm: SolvedArmOffsets = {
    elbOffX: dirSign * (1.7 - strideSin * 3.2 * armPump),
    elbOffY: 4.8 - Math.abs(strideSin) * 0.9 * armPump - elbowBend * 0.42,
    handOffX: dirSign * (2.4 - strideSin * 5.1 * armPump),
    handOffY: 9.1 - Math.max(0, -strideSin) * 3.35 * armPump - elbowBend,
  };

  // Shooting charge wind-up preview (also works on free kicks & penalties!)
  if (
    shootCharge > 0.06 &&
    (actor.hasBall || action === 'sp_free_kick_prep' || action === 'sp_penalty_prep') &&
    !action.startsWith('shot_')
  ) {
    const ch = clamp(shootCharge, 0, 1);
    bodyTilt -= dirSign * 0.16 * ch;
    torsoTwist = -dirSign * 0.38 * ch;
    frontLeg.kneeOffX -= dirSign * 4.0 * ch;
    frontLeg.footOffX -= dirSign * 7.6 * ch;
    frontLeg.footOffY -= 3.8 * ch;
    backArm.elbOffX -= dirSign * 3.6 * ch;
    backArm.elbOffY -= 2.4 * ch;
    backArm.handOffX -= dirSign * 6.0 * ch;
    backArm.handOffY -= 3.8 * ch;
  }

  // 3-Phase Biomechanical Kick Solver:
  // 0.00..0.28 = Preparation / Coiled Backswing
  // 0.28..0.52 = Explosive Ball Contact Strike
  // 0.52..1.00 = Athletic Follow-Through & Weight Recovery
  const applyKickCurve = (
    backSwing: number,
    forwardSwing: number,
    liftPeak: number,
    leanBack: number,
    useBackLeg: boolean,
    hipOpenTwist = 0.42
  ) => {
    const bs = backSwing * varBias;
    const fs = forwardSwing * varBias;
    const lp = liftPeak * varBias;
    let swing = 0;
    let lift = 0;
    if (p < 0.28) {
      const t = smoothstep01(p / 0.28);
      swing = -bs * t;
      lift = lp * 0.46 * t;
      bodyTilt += -dirSign * leanBack * 0.48 * t;
      torsoTwist = -dirSign * hipOpenTwist * t;
    } else if (p < 0.52) {
      const t = smoothstep01((p - 0.28) / 0.24);
      swing = lerp(-bs, fs, t);
      lift = lerp(lp * 0.46, lp, t);
      bodyTilt += -dirSign * leanBack * t;
      torsoTwist = lerp(-dirSign * hipOpenTwist, dirSign * hipOpenTwist * 0.92, t);
    } else {
      const t = smoothstep01((p - 0.52) / 0.48);
      swing = lerp(fs, fs * 0.1, t);
      lift = lerp(lp, 0, t);
      bodyTilt += -dirSign * leanBack * (1 - t * 0.86);
      torsoTwist = lerp(dirSign * hipOpenTwist * 0.92, 0, t);
    }

    const kickLeg = useBackLeg ? backLeg : frontLeg;
    const plantLeg = useBackLeg ? frontLeg : backLeg;
    kickLeg.kneeOffX = swing * 0.56 * dirSign;
    kickLeg.kneeOffY = -lift * 0.46;
    kickLeg.footOffX = swing * dirSign;
    kickLeg.footOffY = -lift;
    kickLeg.bootPitch = clamp(swing * 0.064, -0.52, 0.58) * dirSign;

    // Planted standing leg absorbs torque firmly
    plantLeg.kneeOffX = -dirSign * 1.15;
    plantLeg.footOffX = -dirSign * 1.65;
    plantLeg.footOffY = 0;

    // Counter-balance arms whip dynamically around torso
    const armSpread = Math.sin(p * Math.PI);
    backArm.elbOffX = -dirSign * (4.5 + armSpread * 2.9);
    backArm.elbOffY = 1.5 - armSpread * 2.5;
    backArm.handOffX = -dirSign * (7.4 + armSpread * 4.0);
    backArm.handOffY = 2.4 - armSpread * 4.4;
    frontArm.elbOffX = dirSign * (3.6 + armSpread * 1.9);
    frontArm.elbOffY = 2.7 - armSpread * 1.5;
    frontArm.handOffX = dirSign * (5.8 + armSpread * 2.6);
    frontArm.handOffY = 5.2 - armSpread * 2.6;
  };

  const kickWithBackLeg = (footSign < 0 && dirSign > 0) || (footSign > 0 && dirSign < 0);

  switch (action) {
    // ── 1. IDLE ANIMATIONS ─────────────────────────────────────────────────
    case 'idle_stand': {
      const sway = Math.sin(timeSec * 2.1 + actor.slotIndex * 1.3);
      crouchDrop = 0.25 + Math.abs(sway) * 0.25;
      torsoTwist = sway * 0.06;
      break;
    }
    case 'idle_look_around': {
      const scan = Math.sin(timeSec * 2.4 + actor.slotIndex);
      headYaw = scan * 0.94;
      torsoTwist = scan * 0.16;
      crouchDrop = 0.3;
      break;
    }
    case 'idle_prepare_receive': {
      crouchDrop = 2.1;
      hipSpread = 1.4;
      bodyTilt = dirSign * 0.12;
      headPitch = 0.16;
      backArm = { elbOffX: -dirSign * 3.8, elbOffY: 3.4, handOffX: -dirSign * 5.2, handOffY: 6.2 };
      frontArm = { elbOffX: dirSign * 4.2, elbOffY: 3.2, handOffX: dirSign * 6.0, handOffY: 5.8 };
      break;
    }
    case 'idle_wait_pass': {
      const wave = Math.sin(timeSec * 9.5 + actor.slotIndex) * 1.8;
      crouchDrop = 0.8;
      hipSpread = 1.18;
      frontArm = {
        elbOffX: dirSign * 3.2,
        elbOffY: -3.8,
        handOffX: dirSign * (3.8 + wave * 0.4),
        handOffY: -10.8 + wave * 0.45,
      };
      break;
    }
    case 'idle_hands_on_hips': {
      const breath = Math.sin(timeSec * 3.6 + actor.slotIndex) * 0.65;
      crouchDrop = 1.1 + breath * 0.4;
      bodyTilt = dirSign * 0.1;
      headPitch = 0.28;
      backArm = { elbOffX: -dirSign * 4.6, elbOffY: 4.4, handOffX: -dirSign * 1.2, handOffY: 8.6 };
      frontArm = { elbOffX: dirSign * 4.6, elbOffY: 4.4, handOffX: dirSign * 1.2, handOffY: 8.6 };
      break;
    }
    case 'idle_celebrate_teammate': {
      const hop = Math.abs(Math.sin(timeSec * 7.4 + actor.slotIndex * 1.1));
      rootLift = hop * 4.6;
      bodyTilt = Math.sin(timeSec * 6.2 + actor.slotIndex) * 0.1;
      backArm = { elbOffX: -dirSign * 4.6, elbOffY: -4.8, handOffX: -dirSign * 6.2, handOffY: -11.6 - hop * 2.0 };
      frontArm = { elbOffX: dirSign * 4.8, elbOffY: -5.0, handOffX: dirSign * 6.4, handOffY: -12.0 - hop * 2.2 };
      break;
    }

    // ── 2. MOVEMENT ANIMATIONS ─────────────────────────────────────────────
    case 'move_walk':
      bodyTilt = dirSign * 0.04;
      break;
    case 'move_jog':
      bodyTilt = dirSign * 0.095;
      rootLift = Math.abs(strideSin) * 0.95;
      break;
    case 'move_run':
      bodyTilt = dirSign * 0.155;
      rootLift = Math.abs(strideSin) * 1.5;
      break;
    case 'move_sprint':
      bodyTilt = dirSign * 0.26;
      crouchDrop = 0.8;
      rootLift = Math.abs(strideSin) * 2.35;
      frontArm.elbOffY -= 1.4;
      frontArm.handOffY -= 3.0;
      backArm.elbOffY -= 1.2;
      backArm.handOffY -= 2.6;
      break;
    case 'move_dribble': {
      // Rhythmic two-footed close touches while running with the ball
      const touchBias = actor.anim.dribbleTouchSide;
      bodyTilt = dirSign * 0.16;
      crouchDrop = 1.0;
      headPitch = 0.32;
      torsoTwist += touchBias * 0.12;
      backArm.elbOffX -= dirSign * 1.6;
      frontArm.elbOffX += dirSign * 1.6;
      break;
    }
    case 'move_backpedal':
      bodyTilt = -dirSign * 0.1;
      crouchDrop = 1.5;
      hipSpread = 1.24;
      backArm.elbOffX = -dirSign * 4.0;
      frontArm.elbOffX = dirSign * 4.0;
      break;
    case 'move_sidestep': {
      const shuf = Math.sin(actor.animPhase * 1.35);
      crouchDrop = 1.9;
      hipSpread = 1.42 + Math.abs(shuf) * 0.28;
      bodyTilt = shuf * 0.09;
      backLeg.footOffX = -dirSign * (2.6 + shuf * 2.9);
      frontLeg.footOffX = dirSign * (2.6 - shuf * 2.9);
      backArm = { elbOffX: -dirSign * 4.6, elbOffY: 3.1, handOffX: -dirSign * 7.0, handOffY: 5.4 };
      frontArm = { elbOffX: dirSign * 4.6, elbOffY: 3.1, handOffX: dirSign * 7.0, handOffY: 5.4 };
      break;
    }
    case 'move_accel':
      bodyTilt = dirSign * 0.29;
      crouchDrop = 1.5;
      rootLift = Math.abs(strideSin) * 1.75;
      frontArm.handOffY -= 2.4;
      backArm.handOffY -= 2.0;
      break;
    case 'move_decel':
      bodyTilt = -dirSign * 0.19;
      crouchDrop = 2.1;
      frontLeg.footOffX = dirSign * 5.5;
      frontLeg.kneeOffX = dirSign * 2.8;
      frontLeg.bootPitch = -dirSign * 0.34;
      backArm = { elbOffX: -dirSign * 5.0, elbOffY: 2.0, handOffX: -dirSign * 7.6, handOffY: 3.8 };
      frontArm = { elbOffX: dirSign * 4.4, elbOffY: 2.4, handOffX: dirSign * 6.8, handOffY: 4.5 };
      break;
    case 'move_cut_turn': {
      const bank = clamp(actor.anim.turnRateSmooth * 0.065, -0.28, 0.28);
      bodyTilt = bank;
      crouchDrop = 2.15;
      hipSpread = 1.38;
      torsoTwist = clamp(actor.anim.turnRateSmooth * 0.15, -0.54, 0.54);
      backArm.elbOffX = -dirSign * 5.4;
      frontArm.elbOffX = dirSign * 5.4;
      break;
    }
    case 'move_stop':
      bodyTilt = -dirSign * 0.12;
      crouchDrop = 1.35;
      frontLeg.footOffX = dirSign * 3.6;
      frontLeg.bootPitch = -dirSign * 0.26;
      backLeg.footOffX = -dirSign * 2.3;
      break;
    case 'move_jump': {
      const arc = Math.sin(p * Math.PI);
      rootLift = arc * 9.2;
      bodyTilt = dirSign * 0.08 * arc;
      backLeg.kneeOffY = -arc * 2.8;
      backLeg.footOffY = -arc * 4.4;
      frontLeg.kneeOffY = -arc * 3.4;
      frontLeg.footOffY = -arc * 5.0;
      backArm = { elbOffX: -dirSign * 4.8, elbOffY: -1.8 * arc, handOffX: -dirSign * 7.6, handOffY: -5.2 * arc };
      frontArm = { elbOffX: dirSign * 4.8, elbOffY: -1.8 * arc, handOffX: dirSign * 7.6, handOffY: -5.2 * arc };
      break;
    }
    case 'move_land': {
      // Shock-absorbing athletic knee bend & spring recovery upon landing
      const absorb = Math.sin(p * Math.PI);
      crouchDrop = 3.2 * absorb;
      hipSpread = 1.28;
      bodyTilt = dirSign * 0.14 * absorb;
      backArm = { elbOffX: -dirSign * 4.6, elbOffY: 2.8, handOffX: -dirSign * 7.2, handOffY: 5.0 };
      frontArm = { elbOffX: dirSign * 4.6, elbOffY: 2.8, handOffX: dirSign * 7.2, handOffY: 5.0 };
      break;
    }
    case 'move_stumble_recover': {
      const wob = Math.sin(p * Math.PI * 3);
      const decay = 1 - p * 0.7;
      bodyTilt = (dirSign * 0.22 + wob * 0.26) * decay;
      crouchDrop = 2.2 * decay;
      backArm = { elbOffX: -dirSign * 5.8, elbOffY: -1.0 + wob * 2.8, handOffX: -dirSign * 9.0, handOffY: -2.8 + wob * 3.8 };
      frontArm = { elbOffX: dirSign * 5.8, elbOffY: -1.0 - wob * 2.8, handOffX: dirSign * 9.0, handOffY: -2.8 - wob * 3.8 };
      break;
    }

    // ── 3. BALL CONTROL ANIMATIONS ─────────────────────────────────────────
    case 'ctrl_receive_ground': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 1.6 * w;
      headPitch = 0.36;
      const leg = kickWithBackLeg ? backLeg : frontLeg;
      leg.footOffX = dirSign * (3.8 - w * 2.4);
      leg.footOffY = -1.7 * w;
      leg.bootPitch = -dirSign * 0.38 * w;
      break;
    }
    case 'ctrl_receive_high': {
      const w = Math.sin(p * Math.PI);
      // Alternate chest cushion vs cushioned thigh drop
      if (actor.anim.variant % 2 === 0) {
        rootLift = w * 2.8;
        bodyTilt = -dirSign * 0.32 * w;
        headPitch = -0.34 * w;
        backArm = { elbOffX: -dirSign * 5.4, elbOffY: 1.4, handOffX: -dirSign * 8.0, handOffY: 2.6 };
        frontArm = { elbOffX: dirSign * 5.4, elbOffY: 1.4, handOffX: dirSign * 8.0, handOffY: 2.6 };
        frontLeg.kneeOffY = -2.4 * w;
        frontLeg.footOffY = -2.8 * w;
      } else {
        crouchDrop = 1.4 * w;
        bodyTilt = -dirSign * 0.16 * w;
        const trapLeg = kickWithBackLeg ? backLeg : frontLeg;
        trapLeg.kneeOffX = dirSign * 3.8 * w;
        trapLeg.kneeOffY = -4.6 * w;
        trapLeg.footOffX = dirSign * 5.2 * w;
        trapLeg.footOffY = -5.4 * w;
        trapLeg.bootPitch = -dirSign * 0.35 * w;
      }
      break;
    }
    case 'ctrl_first_touch': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 1.3 * w;
      bodyTilt = dirSign * 0.18 * w;
      const leg = kickWithBackLeg ? backLeg : frontLeg;
      leg.footOffX = dirSign * 5.4 * w;
      leg.footOffY = -1.5 * w;
      break;
    }
    case 'ctrl_trap_stop': {
      // Sole-of-boot ball trap bringing a moving ball dead under control!
      const w = Math.sin(p * Math.PI);
      crouchDrop = 1.9 * w;
      bodyTilt = -dirSign * 0.14 * w;
      headPitch = 0.42;
      const leg = kickWithBackLeg ? backLeg : frontLeg;
      leg.kneeOffX = dirSign * 2.8 * w;
      leg.footOffX = dirSign * 4.4 * w;
      leg.footOffY = -2.4 * w;
      leg.bootPitch = -dirSign * 0.48 * w;
      backArm = { elbOffX: -dirSign * 4.4, elbOffY: 2.6, handOffX: -dirSign * 6.8, handOffY: 4.4 };
      frontArm = { elbOffX: dirSign * 4.4, elbOffY: 2.6, handOffX: dirSign * 6.8, handOffY: 4.4 };
      break;
    }
    case 'ctrl_close_dribble':
      crouchDrop = 1.75;
      bodyTilt = dirSign * 0.13;
      headPitch = 0.38;
      hipSpread = 1.18;
      torsoTwist += actor.anim.dribbleTouchSide * 0.14;
      backArm.elbOffX = -dirSign * 3.8;
      frontArm.elbOffX = dirSign * 3.8;
      break;
    case 'ctrl_shield':
      crouchDrop = 2.5;
      hipSpread = 1.45;
      torsoTwist = -dirSign * 0.58;
      bodyTilt = dirSign * 0.18;
      backArm = { elbOffX: -dirSign * 6.0, elbOffY: 1.6, handOffX: -dirSign * 9.5, handOffY: 2.2 };
      frontArm = { elbOffX: dirSign * 3.2, elbOffY: 3.8, handOffX: dirSign * 4.5, handOffY: 6.5 };
      break;
    case 'ctrl_turn_ball': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 2.1 * w;
      torsoTwist = sd * 0.74 * w;
      bodyTilt = sd * 0.22 * w;
      frontLeg.footOffX = dirSign * 4.6 * Math.cos(p * Math.PI);
      break;
    }
    case 'ctrl_lose_possession': {
      const w = Math.sin(p * Math.PI);
      bodyTilt = -dirSign * 0.25 * w;
      crouchDrop = 1.5 * w;
      backArm = { elbOffX: -dirSign * 4.8, elbOffY: 0.4, handOffX: -dirSign * 7.4, handOffY: -1.8 };
      frontArm = { elbOffX: dirSign * 4.8, elbOffY: 0.4, handOffX: dirSign * 7.4, handOffY: -1.8 };
      break;
    }

    // ── 4. PASSING ANIMATIONS ──────────────────────────────────────────────
    case 'pass_short':
      applyKickCurve(3.7, 6.6, 2.3, 0.08, kickWithBackLeg, 0.28);
      break;
    case 'pass_side_foot':
      applyKickCurve(3.3, 6.2, 2.1, 0.06, kickWithBackLeg, 0.44);
      torsoTwist += dirSign * 0.24 * Math.sin(p * Math.PI);
      break;
    case 'pass_one_touch':
      applyKickCurve(2.2, 7.0, 2.9, 0.11, kickWithBackLeg, 0.36);
      break;
    case 'pass_long':
      applyKickCurve(7.0, 9.8, 4.8, 0.23, kickWithBackLeg, 0.48);
      break;
    case 'pass_through':
      applyKickCurve(5.4, 9.0, 3.3, 0.15, kickWithBackLeg, 0.42);
      break;
    case 'pass_lob':
      applyKickCurve(5.2, 8.8, 5.6, 0.29, kickWithBackLeg, 0.4);
      break;
    case 'pass_cross':
      applyKickCurve(7.2, 10.4, 5.4, 0.25, kickWithBackLeg, 0.56);
      torsoTwist += dirSign * 0.36 * Math.sin(p * Math.PI);
      break;
    case 'pass_first_time_cross':
      applyKickCurve(5.6, 10.0, 6.0, 0.27, kickWithBackLeg, 0.54);
      rootLift = Math.sin(p * Math.PI) * 2.4;
      break;
    case 'pass_backheel': {
      const w = Math.sin(p * Math.PI);
      bodyTilt = dirSign * 0.26 * w;
      const leg = kickWithBackLeg ? backLeg : frontLeg;
      leg.kneeOffX = -dirSign * 4.0 * w;
      leg.footOffX = -dirSign * 8.6 * w;
      leg.footOffY = -3.0 * w;
      leg.bootPitch = -dirSign * 0.44 * w;
      break;
    }

    // ── 5. SHOOTING ANIMATIONS (Prep -> Contact -> Follow-through) ─────────
    case 'shot_normal':
      applyKickCurve(7.0, 10.0, 4.8, 0.21, kickWithBackLeg, 0.46);
      break;
    case 'shot_power':
      applyKickCurve(8.6, 11.8, 6.4, 0.31, kickWithBackLeg, 0.54);
      rootLift = p > 0.34 && p < 0.78 ? Math.sin(((p - 0.34) / 0.44) * Math.PI) * 3.0 : 0;
      break;
    case 'shot_placed':
      applyKickCurve(5.8, 9.0, 4.5, 0.17, kickWithBackLeg, 0.56);
      torsoTwist += dirSign * 0.34 * Math.sin(p * Math.PI);
      break;
    case 'shot_long':
      applyKickCurve(9.0, 12.2, 6.8, 0.33, kickWithBackLeg, 0.58);
      rootLift = p > 0.32 && p < 0.76 ? Math.sin(((p - 0.32) / 0.44) * Math.PI) * 3.2 : 0;
      break;
    case 'shot_chip':
      applyKickCurve(3.4, 6.0, 3.8, 0.13, kickWithBackLeg, 0.3);
      crouchDrop = 1.5 * Math.sin(p * Math.PI);
      break;
    case 'shot_curved':
      applyKickCurve(7.6, 10.8, 5.6, 0.27, kickWithBackLeg, 0.62);
      torsoTwist = dirSign * 0.55 * Math.sin(p * Math.PI);
      break;
    case 'shot_weak_foot':
      applyKickCurve(5.5, 8.6, 3.8, 0.25, !kickWithBackLeg, 0.38);
      torsoTwist = -dirSign * 0.3 * Math.sin(p * Math.PI);
      break;
    case 'shot_half_volley':
      applyKickCurve(6.4, 9.8, 5.0, 0.13, kickWithBackLeg, 0.48);
      crouchDrop = 1.9 * Math.sin(p * Math.PI);
      break;
    case 'shot_volley': {
      const arc = Math.sin(p * Math.PI);
      rootLift = arc * 7.2;
      bodyTilt = -dirSign * 0.72 * arc;
      applyKickCurve(7.4, 11.8, 9.2, 0.25, kickWithBackLeg, 0.6);
      break;
    }
    case 'shot_bicycle': {
      const arc = Math.sin(p * Math.PI);
      rootLift = arc * 13.0;
      bodyTilt = -dirSign * Math.PI * 0.9 * smoothstep01(p < 0.72 ? p / 0.72 : (1 - p) / 0.28);
      const scissor = Math.sin((p - 0.22) * Math.PI * 2.1);
      frontLeg.kneeOffX = dirSign * (3.6 + scissor * 4.6);
      frontLeg.footOffX = dirSign * (6.4 + scissor * 7.4);
      frontLeg.footOffY = -6.8 - Math.max(0, scissor) * 6.4;
      backLeg.kneeOffX = -dirSign * (2.6 + scissor * 3.4);
      backLeg.footOffX = -dirSign * (4.6 + scissor * 5.2);
      backLeg.footOffY = -4.4;
      backArm = { elbOffX: -dirSign * 5.8, elbOffY: -1.5, handOffX: -dirSign * 8.6, handOffY: -3.4 };
      frontArm = { elbOffX: dirSign * 5.8, elbOffY: -1.5, handOffX: dirSign * 8.6, handOffY: -3.4 };
      break;
    }
    case 'shot_header': {
      const jump = Math.sin(p * Math.PI);
      rootLift = jump * 10.4;
      if (p < 0.36) {
        const t = smoothstep01(p / 0.36);
        bodyTilt = -dirSign * 0.26 * t;
        headPitch = -0.48 * t;
      } else if (p < 0.64) {
        const t = smoothstep01((p - 0.36) / 0.28);
        bodyTilt = lerp(-dirSign * 0.26, dirSign * 0.35, t);
        headPitch = lerp(-0.48, 0.62, t);
      } else {
        const t = smoothstep01((p - 0.64) / 0.36);
        bodyTilt = lerp(dirSign * 0.35, 0, t);
        headPitch = lerp(0.62, 0, t);
      }
      backLeg.footOffY = -jump * 4.4;
      frontLeg.footOffY = -jump * 4.0;
      backArm = { elbOffX: -dirSign * 5.5, elbOffY: 0.8, handOffX: -dirSign * 8.4, handOffY: -1.6 };
      frontArm = { elbOffX: dirSign * 5.5, elbOffY: 0.8, handOffX: dirSign * 8.4, handOffY: -1.6 };
      break;
    }

    // ── 6. DRIBBLING & SKILLS ──────────────────────────────────────────────
    case 'skill_stepover': {
      const cyc = Math.sin(p * Math.PI * 4);
      const lift = Math.abs(Math.sin(p * Math.PI * 2));
      crouchDrop = 2.1;
      bodyTilt = cyc * 0.24;
      torsoTwist = cyc * 0.48;
      frontLeg.footOffX = dirSign * 4.0 + cyc * 4.8;
      frontLeg.footOffY = -lift * 3.4;
      backLeg.footOffX = -dirSign * 2.5 - cyc * 2.3;
      backArm.elbOffX = -dirSign * 5.6;
      frontArm.elbOffX = dirSign * 5.6;
      break;
    }
    case 'skill_body_feint': {
      const dip = p < 0.5 ? Math.sin((p / 0.5) * Math.PI) : -Math.sin(((p - 0.5) / 0.5) * Math.PI);
      crouchDrop = 2.7 * Math.abs(dip);
      bodyTilt = sd * dip * 0.36;
      torsoTwist = sd * dip * 0.64;
      hipSpread = 1.4;
      backArm.elbOffX = -dirSign * 5.9;
      frontArm.elbOffX = dirSign * 5.9;
      break;
    }
    case 'skill_drag_back': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 1.7 * w;
      bodyTilt = -dirSign * 0.22 * w;
      torsoTwist = sd * 0.58 * w;
      frontLeg.footOffX = dirSign * lerp(5.4, -3.8, p);
      frontLeg.footOffY = -2.3 * w;
      break;
    }
    case 'skill_ball_roll': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 1.8 * w;
      bodyTilt = sd * 0.18 * w;
      frontLeg.footOffX = dirSign * 3.3 + sd * 4.0 * w;
      frontLeg.footOffY = -2.5 * w;
      break;
    }
    case 'skill_roulette': {
      const spin = Math.sin(p * Math.PI * 2);
      crouchDrop = 1.9 * Math.sin(p * Math.PI);
      torsoTwist = sd * spin * 0.94;
      bodyTilt = sd * Math.sin(p * Math.PI) * 0.2;
      frontLeg.footOffX = spin * 5.8;
      frontLeg.footOffY = -2.8 * Math.abs(spin);
      backLeg.footOffX = -spin * 4.6;
      backArm = { elbOffX: -dirSign * 4.3, elbOffY: 2.2, handOffX: -dirSign * 6.2, handOffY: 3.4 };
      frontArm = { elbOffX: dirSign * 4.3, elbOffY: 2.2, handOffX: dirSign * 6.2, handOffY: 3.4 };
      break;
    }
    case 'skill_quick_turn': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 2.5 * w;
      bodyTilt = sd * 0.3 * w;
      torsoTwist = sd * 0.68 * w;
      frontLeg.footOffX = -dirSign * 4.4 * w;
      break;
    }
    case 'skill_nutmeg': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 2.3 * w;
      bodyTilt = dirSign * 0.29 * w;
      frontLeg.footOffX = dirSign * 8.0 * w;
      frontLeg.footOffY = -1.5 * w;
      break;
    }
    case 'skill_fake_shot': {
      if (p < 0.46) {
        const t = smoothstep01(p / 0.46);
        bodyTilt = -dirSign * 0.24 * t;
        frontLeg.footOffX = -dirSign * 7.8 * t;
        frontLeg.footOffY = -4.4 * t;
        backArm.elbOffX = -dirSign * 5.8;
        backArm.handOffY = -2.6;
      } else {
        const t = smoothstep01((p - 0.46) / 0.54);
        crouchDrop = 2.5 * Math.sin(t * Math.PI);
        bodyTilt = sd * 0.3 * Math.sin(t * Math.PI);
        torsoTwist = sd * 0.68 * Math.sin(t * Math.PI);
        frontLeg.footOffX = dirSign * 4.8 * Math.sin(t * Math.PI);
      }
      break;
    }
    case 'skill_burst': {
      const w = Math.sin(p * Math.PI);
      bodyTilt = dirSign * (0.29 + 0.09 * w);
      crouchDrop = 1.7 * w;
      frontLeg.footOffX = dirSign * 7.4 * w;
      break;
    }

    // ── 7. DEFENSIVE ANIMATIONS ────────────────────────────────────────────
    case 'def_stance':
      crouchDrop = 2.6;
      hipSpread = 1.48;
      bodyTilt = dirSign * 0.14;
      backArm = { elbOffX: -dirSign * 5.2, elbOffY: 2.8, handOffX: -dirSign * 7.8, handOffY: 4.4 };
      frontArm = { elbOffX: dirSign * 5.0, elbOffY: 2.6, handOffX: dirSign * 7.6, handOffY: 4.2 };
      break;
    case 'def_block_shot': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 2.3 * w;
      torsoTwist = -dirSign * 0.66 * w;
      bodyTilt = -dirSign * 0.16 * w;
      frontLeg.kneeOffX = dirSign * 5.4 * w;
      frontLeg.footOffX = dirSign * 9.8 * w;
      frontLeg.footOffY = -2.5 * w;
      backArm = { elbOffX: -dirSign * 2.2, elbOffY: 4.6, handOffX: -dirSign * 0.6, handOffY: 8.4 };
      frontArm = { elbOffX: -dirSign * 1.4, elbOffY: 4.8, handOffX: -dirSign * 0.2, handOffY: 8.6 };
      break;
    }
    case 'def_stand_tackle': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 2.9 * w;
      bodyTilt = dirSign * 0.27 * w;
      frontLeg.kneeOffX = dirSign * 5.8 * w;
      frontLeg.footOffX = dirSign * 10.0 * w;
      frontLeg.footOffY = -0.8 * w;
      backLeg.footOffX = -dirSign * 5.3 * w;
      break;
    }
    case 'def_slide_tackle': {
      rootLift = -2.2;
      bodyTilt = -dirSign * 1.06;
      frontLeg.kneeOffX = dirSign * 5.9;
      frontLeg.footOffX = dirSign * 10.8;
      frontLeg.footOffY = -0.5;
      backLeg.kneeOffX = -dirSign * 2.5;
      backLeg.footOffX = -dirSign * 4.3;
      backLeg.footOffY = -2.6;
      backArm = { elbOffX: -dirSign * 3.8, elbOffY: 5.5, handOffX: -dirSign * 5.4, handOffY: 9.8 };
      frontArm = { elbOffX: dirSign * 4.5, elbOffY: -1.0, handOffX: dirSign * 7.2, handOffY: -3.2 };
      break;
    }
    case 'def_intercept': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 2.1 * w;
      bodyTilt = dirSign * 0.25 * w;
      frontLeg.footOffX = dirSign * 9.4 * w;
      frontLeg.footOffY = -2.7 * w;
      break;
    }
    case 'def_jump_block': {
      const jump = Math.sin(p * Math.PI);
      rootLift = jump * 9.0;
      bodyTilt = 0;
      backLeg.footOffY = -jump * 2.8;
      frontLeg.footOffY = -jump * 2.8;
      backArm = { elbOffX: -dirSign * 2.0, elbOffY: 4.5, handOffX: -dirSign * 0.8, handOffY: 8.2 };
      frontArm = { elbOffX: dirSign * 2.0, elbOffY: 4.5, handOffX: dirSign * 0.8, handOffY: 8.2 };
      break;
    }
    case 'def_shoulder_challenge': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 1.7 * w;
      bodyTilt = dirSign * 0.25 * w;
      torsoTwist = dirSign * 0.48 * w;
      frontArm = { elbOffX: dirSign * 3.4, elbOffY: 3.6, handOffX: dirSign * 2.6, handOffY: 7.4 };
      break;
    }
    case 'def_recover': {
      const t = smoothstep01(p);
      crouchDrop = lerp(3.4, 0, t);
      bodyTilt = dirSign * lerp(0.35, 0.12, t);
      break;
    }

    // ── 8. GOALKEEPER ANIMATIONS ───────────────────────────────────────────
    case 'gk_ready':
      crouchDrop = 2.6;
      hipSpread = 1.52;
      bodyTilt = dirSign * 0.08;
      backArm = { elbOffX: -dirSign * 4.8, elbOffY: 3.2, handOffX: -dirSign * 6.4, handOffY: 5.8 };
      frontArm = { elbOffX: dirSign * 4.8, elbOffY: 3.2, handOffX: dirSign * 6.4, handOffY: 5.8 };
      break;
    case 'gk_lateral': {
      const shuf = Math.sin(actor.animPhase * 1.45);
      crouchDrop = 2.4;
      hipSpread = 1.48 + Math.abs(shuf) * 0.26;
      bodyTilt = shuf * 0.1;
      backLeg.footOffX = -dirSign * (2.6 + shuf * 3.0);
      frontLeg.footOffX = dirSign * (2.6 - shuf * 3.0);
      backArm = { elbOffX: -dirSign * 5.0, elbOffY: 2.8, handOffX: -dirSign * 6.8, handOffY: 5.2 };
      frontArm = { elbOffX: dirSign * 5.0, elbOffY: 2.8, handOffX: dirSign * 6.8, handOffY: 5.2 };
      break;
    }
    case 'gk_prepare_shot': {
      const hop = Math.abs(Math.sin(timeSec * 12));
      rootLift = hop * 1.8;
      crouchDrop = 3.2 - hop * 0.8;
      hipSpread = 1.62;
      bodyTilt = dirSign * 0.12;
      backArm = { elbOffX: -dirSign * 5.6, elbOffY: 2.2, handOffX: -dirSign * 7.8, handOffY: 3.6 };
      frontArm = { elbOffX: dirSign * 5.6, elbOffY: 2.2, handOffX: dirSign * 7.8, handOffY: 3.6 };
      break;
    }
    case 'gk_penalty_ready': {
      // Iconic EA FC penalty goalkeeper distraction bounce & glove wave on the goal line!
      const bounce = Math.abs(Math.sin(timeSec * 7.2));
      const wave = Math.sin(timeSec * 5.6);
      rootLift = bounce * 1.9;
      crouchDrop = 2.8 - bounce * 0.9;
      hipSpread = 1.68;
      bodyTilt = wave * 0.12;
      backArm = {
        elbOffX: -dirSign * (5.6 + Math.abs(wave) * 0.8),
        elbOffY: 0.4 + wave * 1.8,
        handOffX: -dirSign * (9.2 + Math.abs(wave) * 1.2),
        handOffY: -1.8 + wave * 2.8,
      };
      frontArm = {
        elbOffX: dirSign * (5.6 + Math.abs(wave) * 0.8),
        elbOffY: 0.4 - wave * 1.8,
        handOffX: dirSign * (9.2 + Math.abs(wave) * 1.2),
        handOffY: -1.8 - wave * 2.8,
      };
      break;
    }
    case 'gk_dive_left':
    case 'gk_dive_right': {
      const diveSign = action === 'gk_dive_left' ? -1 : 1;
      const tiltDir = screenDiveTilt !== 0 ? screenDiveTilt : diveSign;
      const arc = Math.sin(clamp(p, 0, 1) * Math.PI);
      const extend = smoothstep01(Math.min(1, p * 2.4));
      rootLift = 1.4 + arc * 5.6;
      bodyTilt = tiltDir * (1.02 + arc * 0.26);
      backArm = {
        elbOffX: -dirSign * (3.2 + extend * 1.2),
        elbOffY: -6.0 - extend * 1.8,
        handOffX: -dirSign * (4.6 + extend * 1.8),
        handOffY: -14.2 - extend * 2.2,
      };
      frontArm = {
        elbOffX: dirSign * (3.4 + extend * 1.4),
        elbOffY: -6.2 - extend * 1.8,
        handOffX: dirSign * (4.8 + extend * 2.0),
        handOffY: -14.6 - extend * 2.4,
      };
      backLeg.kneeOffX = -tiltDir * 1.8 * arc;
      backLeg.footOffY = -2.8 - arc * 1.4;
      frontLeg.footOffY = -3.4 - arc * 1.8;
      break;
    }
    case 'gk_dive_low_left':
    case 'gk_dive_low_right': {
      // Grass-skimming low corner fingertip dive!
      const diveSign = action === 'gk_dive_low_left' ? -1 : 1;
      const tiltDir = screenDiveTilt !== 0 ? screenDiveTilt : diveSign;
      const arc = Math.sin(clamp(p, 0, 1) * Math.PI);
      const extend = smoothstep01(Math.min(1, p * 2.6));
      rootLift = -1.6 + arc * 1.4;
      crouchDrop = 1.8;
      bodyTilt = tiltDir * (1.28 + arc * 0.16);
      backArm = {
        elbOffX: -dirSign * (3.0 + extend * 1.4),
        elbOffY: -6.2 - extend * 2.0,
        handOffX: -dirSign * (4.2 + extend * 1.8),
        handOffY: -15.0 - extend * 2.6,
      };
      frontArm = {
        elbOffX: dirSign * (3.4 + extend * 1.5),
        elbOffY: -6.0 - extend * 2.0,
        handOffX: dirSign * (4.6 + extend * 2.0),
        handOffY: -14.6 - extend * 2.4,
      };
      backLeg.footOffY = -1.4;
      frontLeg.footOffY = -1.8;
      break;
    }
    case 'gk_dive_high_left':
    case 'gk_dive_high_right': {
      // Explosive airborne top-bins stretch save!
      const diveSign = action === 'gk_dive_high_left' ? -1 : 1;
      const tiltDir = screenDiveTilt !== 0 ? screenDiveTilt : diveSign;
      const arc = Math.sin(clamp(p, 0, 1) * Math.PI);
      const extend = smoothstep01(Math.min(1, p * 2.5));
      rootLift = 3.2 + arc * 9.8;
      bodyTilt = tiltDir * (0.78 + arc * 0.28);
      backArm = {
        elbOffX: -dirSign * (2.6 + extend * 1.0),
        elbOffY: -6.8 - extend * 2.0,
        handOffX: -dirSign * (3.6 + extend * 1.6),
        handOffY: -15.6 - extend * 2.6,
      };
      frontArm = {
        elbOffX: dirSign * (2.8 + extend * 1.2),
        elbOffY: -7.0 - extend * 2.2,
        handOffX: dirSign * (3.8 + extend * 1.8),
        handOffY: -16.2 - extend * 2.8,
      };
      backLeg.kneeOffX = -tiltDir * 2.4 * arc;
      backLeg.footOffY = -4.2 - arc * 2.0;
      frontLeg.footOffY = -5.0 - arc * 2.2;
      break;
    }
    case 'gk_dive_up': {
      const arc = Math.sin(clamp(p, 0, 1) * Math.PI);
      rootLift = arc * 12.6;
      bodyTilt = (screenDiveTilt || dirSign) * 0.42 * arc;
      backArm = { elbOffX: -dirSign * 2.4, elbOffY: -6.8, handOffX: -dirSign * 3.0, handOffY: -15.4 };
      frontArm = { elbOffX: dirSign * 2.4, elbOffY: -7.0, handOffX: dirSign * 2.8, handOffY: -16.0 };
      backLeg.footOffY = -arc * 3.4;
      frontLeg.footOffY = -arc * 4.6;
      break;
    }
    case 'gk_catch': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 1.8 * w;
      ballInHands = true;
      backArm = { elbOffX: -dirSign * 3.6, elbOffY: 3.6, handOffX: -dirSign * 0.8, handOffY: 4.8 };
      frontArm = { elbOffX: dirSign * 3.6, elbOffY: 3.6, handOffX: dirSign * 0.8, handOffY: 4.8 };
      break;
    }
    case 'gk_parry': {
      const w = Math.sin(p * Math.PI);
      rootLift = w * 3.4;
      bodyTilt = (screenDiveTilt || dirSign) * 0.6 * w;
      backArm = { elbOffX: -dirSign * 4.6, elbOffY: -3.2, handOffX: -dirSign * 8.8, handOffY: -8.6 };
      frontArm = { elbOffX: dirSign * 5.2, elbOffY: -3.8, handOffX: dirSign * 10.0, handOffY: -9.8 };
      break;
    }
    case 'gk_punch': {
      const jump = Math.sin(p * Math.PI);
      rootLift = jump * 11.0;
      bodyTilt = dirSign * 0.18 * jump;
      backArm = { elbOffX: -dirSign * 3.2, elbOffY: -5.4, handOffX: -dirSign * 2.2, handOffY: -13.0 };
      frontArm = { elbOffX: dirSign * 3.6, elbOffY: -5.8, handOffX: dirSign * 4.2, handOffY: -13.8 };
      frontLeg.kneeOffY = -4.2 * jump;
      frontLeg.footOffY = -4.8 * jump;
      break;
    }
    case 'gk_close_save': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 3.9 * w;
      hipSpread = 1.74;
      frontLeg.footOffX = dirSign * 8.8 * w;
      backLeg.footOffX = -dirSign * 6.6 * w;
      backArm = { elbOffX: -dirSign * 6.4, elbOffY: 0.2, handOffX: -dirSign * 10.6, handOffY: -2.2 };
      frontArm = { elbOffX: dirSign * 6.4, elbOffY: 0.2, handOffX: dirSign * 10.6, handOffY: -2.2 };
      break;
    }
    case 'gk_one_on_one': {
      const w = Math.sin(p * Math.PI);
      rootLift = -2.4 * w;
      crouchDrop = 4.2 * w;
      bodyTilt = dirSign * 0.72 * w;
      hipSpread = 1.66;
      backArm = { elbOffX: -dirSign * 5.6, elbOffY: 3.4, handOffX: -dirSign * 9.4, handOffY: 5.8 };
      frontArm = { elbOffX: dirSign * 6.2, elbOffY: 2.8, handOffX: dirSign * 10.2, handOffY: 4.6 };
      break;
    }
    case 'gk_collect': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 4.2 * w;
      bodyTilt = dirSign * 0.34 * w;
      ballInHands = p > 0.45;
      backArm = { elbOffX: -dirSign * 2.4, elbOffY: 6.4, handOffX: dirSign * 1.4, handOffY: 12.2 };
      frontArm = { elbOffX: dirSign * 3.4, elbOffY: 6.2, handOffX: dirSign * 2.8, handOffY: 12.2 };
      break;
    }
    case 'gk_goal_kick':
      applyKickCurve(8.4, 11.4, 6.2, 0.28, kickWithBackLeg, 0.5);
      break;
    case 'gk_throw': {
      ballInHands = p < 0.48;
      if (p < 0.42) {
        const t = smoothstep01(p / 0.42);
        bodyTilt = -dirSign * 0.22 * t;
        torsoTwist = -dirSign * 0.55 * t;
        frontArm = { elbOffX: -dirSign * 4.5 * t, elbOffY: -3.2 * t, handOffX: -dirSign * 7.8 * t, handOffY: -8.6 * t };
      } else {
        const t = smoothstep01((p - 0.42) / 0.58);
        bodyTilt = lerp(-dirSign * 0.22, dirSign * 0.24, t);
        torsoTwist = lerp(-dirSign * 0.55, dirSign * 0.45, t);
        frontArm = { elbOffX: dirSign * 5.6 * t, elbOffY: -2.0 + t * 5.2, handOffX: dirSign * 9.8 * t, handOffY: -4.2 + t * 8.6 };
      }
      break;
    }
    case 'gk_celebrate_save': {
      const pump = Math.abs(Math.sin(p * Math.PI * 3));
      rootLift = pump * 2.8;
      backArm = { elbOffX: -dirSign * 4.8, elbOffY: -1.8 - pump * 2.2, handOffX: -dirSign * 6.2, handOffY: -6.4 - pump * 3.2 };
      frontArm = { elbOffX: dirSign * 4.8, elbOffY: -1.8 - pump * 2.2, handOffX: dirSign * 6.2, handOffY: -6.4 - pump * 3.2 };
      break;
    }
    case 'gk_concede_react': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 3.2 * w;
      bodyTilt = dirSign * 0.22 * w;
      headPitch = 0.52 * w;
      backArm = { elbOffX: -dirSign * 4.0, elbOffY: 4.8, handOffX: -dirSign * 1.4, handOffY: 9.2 };
      frontArm = { elbOffX: dirSign * 4.0, elbOffY: 4.8, handOffX: dirSign * 1.4, handOffY: 9.2 };
      break;
    }

    // ── 9. FOULS & PHYSICAL CONTACT ────────────────────────────────────────
    case 'foul_shoulder_hit': {
      const w = Math.sin(p * Math.PI);
      bodyTilt = -dirSign * 0.35 * w;
      torsoTwist = -dirSign * 0.5 * w;
      backArm.elbOffX = -dirSign * 5.8;
      frontArm.elbOffX = dirSign * 5.4;
      break;
    }
    case 'foul_trip': {
      const w = Math.sin(p * Math.PI);
      bodyTilt = dirSign * 0.54 * w;
      crouchDrop = 2.7 * w;
      frontLeg.footOffX = -dirSign * 3.9 * w;
      frontLeg.footOffY = -3.5 * w;
      backArm = { elbOffX: -dirSign * 5.6, elbOffY: -0.8, handOffX: -dirSign * 8.6, handOffY: -2.4 };
      frontArm = { elbOffX: dirSign * 5.8, elbOffY: 1.6, handOffX: dirSign * 9.2, handOffY: 4.8 };
      break;
    }
    case 'foul_lose_balance': {
      const wob = Math.sin(p * Math.PI * 3);
      bodyTilt = wob * 0.34;
      crouchDrop = 1.7;
      backArm = { elbOffX: -dirSign * 6.2, elbOffY: -1.4 + wob * 2.6, handOffX: -dirSign * 9.6, handOffY: -3.2 + wob * 3.6 };
      frontArm = { elbOffX: dirSign * 6.2, elbOffY: -1.4 - wob * 2.6, handOffX: dirSign * 9.6, handOffY: -3.2 - wob * 3.6 };
      break;
    }
    case 'foul_fall_forward': {
      const t = smoothstep01(p * 1.35);
      rootLift = -3.4 * t + Math.sin(Math.min(1, p * 2.2) * Math.PI) * 1.4;
      bodyTilt = dirSign * 1.32 * t;
      frontArm = { elbOffX: dirSign * 4.8, elbOffY: 2.2, handOffX: dirSign * 8.6, handOffY: 6.4 };
      backArm = { elbOffX: -dirSign * 3.6, elbOffY: 1.4, handOffX: -dirSign * 6.4, handOffY: 2.8 };
      break;
    }
    case 'foul_fall_backward':
    case 'foul_slide_fall':
    case 'def_fall_contact': {
      const t = smoothstep01(p * 1.3);
      rootLift = -3.6 * t + Math.sin(Math.min(1, p * 2.0) * Math.PI) * 2.2;
      bodyTilt = -dirSign * 1.28 * t;
      frontLeg.footOffX = dirSign * 6.8 * t;
      frontLeg.footOffY = -4.8 * t;
      backArm = { elbOffX: -dirSign * 5.2, elbOffY: 2.8, handOffX: -dirSign * 8.2, handOffY: 5.2 };
      frontArm = { elbOffX: dirSign * 4.4, elbOffY: -2.4, handOffX: dirSign * 7.2, handOffY: -5.2 };
      break;
    }
    case 'foul_get_up':
    case 'def_get_up': {
      const t = smoothstep01(p);
      rootLift = lerp(-3.2, 0, t);
      crouchDrop = lerp(5.2, 0.4, t);
      bodyTilt = dirSign * lerp(0.85, 0.08, t);
      frontArm = {
        elbOffX: dirSign * lerp(4.2, 2.2, t),
        elbOffY: lerp(6.2, 4.8, t),
        handOffX: dirSign * lerp(6.8, 2.8, t),
        handOffY: lerp(12.2, 9.2, t),
      };
      break;
    }
    case 'foul_react': {
      const w = Math.sin(p * Math.PI);
      crouchDrop = 2.6 * w;
      bodyTilt = dirSign * 0.22 * w;
      frontArm = { elbOffX: dirSign * 2.8, elbOffY: 6.2, handOffX: dirSign * 3.8, handOffY: 11.4 };
      backArm = { elbOffX: -dirSign * 4.6, elbOffY: -2.8, handOffX: -dirSign * 6.8, handOffY: -7.8 };
      break;
    }
    case 'foul_complain': {
      const gest = Math.sin(p * Math.PI * 4) * 1.8;
      bodyTilt = dirSign * 0.08;
      headYaw = Math.sin(p * Math.PI * 2) * 0.55;
      backArm = { elbOffX: -dirSign * 5.2, elbOffY: 0.4 + gest * 0.4, handOffX: -dirSign * 8.2, handOffY: -2.6 + gest };
      frontArm = { elbOffX: dirSign * 5.4, elbOffY: 0.2 - gest * 0.4, handOffX: dirSign * 8.6, handOffY: -3.0 - gest };
      break;
    }

    // ── 10. SET PIECE ANIMATIONS ───────────────────────────────────────────
    case 'sp_free_kick_prep': {
      // Iconic focused EA FC free-kick stance (hands on hips, deep breath, locked eyes on goal)
      const breath = Math.sin(timeSec * 2.6) * 0.45;
      crouchDrop = 0.65 + breath * 0.35;
      hipSpread = 1.44;
      bodyTilt = dirSign * 0.04;
      headPitch = 0.08;
      if (shootCharge <= 0.06) {
        backArm = { elbOffX: -dirSign * 4.8, elbOffY: 4.0, handOffX: -dirSign * 1.3, handOffY: 8.2 };
        frontArm = { elbOffX: dirSign * 4.8, elbOffY: 4.0, handOffX: dirSign * 1.3, handOffY: 8.2 };
      }
      break;
    }
    case 'sp_penalty_prep': {
      // Poised penalty run-up stance staring down the goalkeeper
      const poise = Math.sin(timeSec * 3.2) * 0.35;
      crouchDrop = 0.8 + poise * 0.3;
      hipSpread = 1.32;
      bodyTilt = dirSign * 0.06;
      if (shootCharge <= 0.06) {
        backArm = { elbOffX: -dirSign * 4.4, elbOffY: 4.2, handOffX: -dirSign * 1.1, handOffY: 8.4 };
        frontArm = { elbOffX: dirSign * 4.4, elbOffY: 4.2, handOffX: dirSign * 1.1, handOffY: 8.4 };
      }
      break;
    }
    case 'sp_corner_prep': {
      // One arm raised high signaling the corner kick routine to teammates in the box!
      const wave = Math.sin(timeSec * 4.2) * 0.5;
      crouchDrop = 0.5;
      hipSpread = 1.2;
      frontArm = {
        elbOffX: dirSign * 2.6,
        elbOffY: -4.2,
        handOffX: dirSign * (2.2 + wave),
        handOffY: -12.6,
      };
      backArm = { elbOffX: -dirSign * 3.4, elbOffY: 4.4, handOffX: -dirSign * 1.8, handOffY: 8.6 };
      break;
    }
    case 'sp_corner_kick': {
      // Sweeping whipped corner delivery with open-hip torque
      applyKickCurve(7.8, 11.0, 5.8, 0.28, kickWithBackLeg, 0.62);
      torsoTwist += dirSign * 0.38 * Math.sin(p * Math.PI);
      break;
    }
    case 'sp_throw_in_prep': {
      // Authentic FIFA two-handed overhead throw-in hold behind/above head!
      const sway = Math.sin(timeSec * 2.8) * 0.06;
      ballInHands = true;
      bodyTilt = -dirSign * 0.14 + sway;
      hipSpread = 1.25;
      frontLeg.footOffX = dirSign * 2.6;
      backLeg.footOffX = -dirSign * 2.8;
      backArm = { elbOffX: -dirSign * 2.4, elbOffY: -5.4, handOffX: -dirSign * 1.0, handOffY: -11.4 };
      frontArm = { elbOffX: dirSign * 2.4, elbOffY: -5.4, handOffX: dirSign * 1.0, handOffY: -11.4 };
      break;
    }
    case 'sp_throw_in': {
      // Arch back (0..0.38) -> whip both arms overhead forward to launch ball (0.38..1.0)
      ballInHands = p < 0.46;
      if (p < 0.38) {
        const t = smoothstep01(p / 0.38);
        bodyTilt = -dirSign * (0.14 + 0.24 * t);
        backArm = { elbOffX: -dirSign * (2.4 + 1.8 * t), elbOffY: -5.4 - 1.0 * t, handOffX: -dirSign * (1.2 + 2.8 * t), handOffY: -11.4 - 0.6 * t };
        frontArm = { elbOffX: dirSign * (2.0 - 2.6 * t), elbOffY: -5.4 - 1.0 * t, handOffX: dirSign * (0.6 - 3.6 * t), handOffY: -11.4 - 0.6 * t };
      } else {
        const t = smoothstep01((p - 0.38) / 0.62);
        bodyTilt = lerp(-dirSign * 0.38, dirSign * 0.24, t);
        backArm = {
          elbOffX: lerp(-dirSign * 4.2, dirSign * 3.8, t),
          elbOffY: lerp(-6.4, -1.8, t),
          handOffX: lerp(-dirSign * 4.0, dirSign * 7.8, t),
          handOffY: lerp(-12.0, -4.6, t),
        };
        frontArm = {
          elbOffX: lerp(-dirSign * 0.6, dirSign * 4.6, t),
          elbOffY: lerp(-6.4, -1.4, t),
          handOffX: lerp(-dirSign * 3.0, dirSign * 8.6, t),
          handOffY: lerp(-12.0, -3.8, t),
        };
      }
      frontLeg.footOffX = dirSign * 3.2;
      backLeg.footOffX = -dirSign * 2.8;
      break;
    }
    case 'sp_wall_stance': {
      // Iconic defensive free-kick wall posture: shoulders tight, hands crossed protectively in front!
      const tension = Math.sin(timeSec * 5.0 + actor.slotIndex) * 0.25;
      crouchDrop = 1.3 + tension;
      hipSpread = 0.88;
      bodyTilt = dirSign * 0.05;
      backArm = { elbOffX: -dirSign * 2.6, elbOffY: 4.8, handOffX: -dirSign * 0.4, handOffY: 9.2 };
      frontArm = { elbOffX: dirSign * 2.6, elbOffY: 4.8, handOffX: dirSign * 0.4, handOffY: 9.2 };
      break;
    }
    case 'sp_wall_jump': {
      // Explosive vertical free-kick wall leap with arms pinned tightly to torso!
      const jump = Math.sin(p * Math.PI);
      rootLift = jump * 10.2;
      bodyTilt = 0;
      hipSpread = 0.9;
      backLeg.footOffY = -jump * 3.2;
      frontLeg.footOffY = -jump * 3.2;
      backArm = { elbOffX: -dirSign * 2.2, elbOffY: 4.6, handOffX: -dirSign * 0.5, handOffY: 8.8 };
      frontArm = { elbOffX: dirSign * 2.2, elbOffY: 4.6, handOffX: dirSign * 0.5, handOffY: 8.8 };
      break;
    }

    // ── 11. CELEBRATIONS & DISAPPOINTMENT ──────────────────────────────────
    case 'celeb_run': {
      // Exuberant airplane / roaring sprint celebration with sweeping arms!
      const hop = Math.abs(strideSin);
      rootLift = 1.2 + hop * 2.6;
      bodyTilt = dirSign * 0.14;
      headPitch = -0.22;
      backArm = { elbOffX: -dirSign * 6.0, elbOffY: -1.4, handOffX: -dirSign * 11.0, handOffY: -3.6 };
      frontArm = { elbOffX: dirSign * 6.0, elbOffY: -1.4, handOffX: dirSign * 11.0, handOffY: -3.6 };
      break;
    }
    case 'celeb_knee_slide': {
      // Iconic EA FC turf knee-slide: drop to bent knees, lean back triumphantly, arms spread/pumping!
      const slideIn = smoothstep01(Math.min(1, p * 3.2));
      const standUp = p > 0.78 ? smoothstep01((p - 0.78) / 0.22) : 0;
      const k = slideIn * (1 - standUp);
      rootLift = -2.8 * k;
      crouchDrop = 4.6 * k;
      bodyTilt = -dirSign * 0.34 * k;
      headPitch = -0.3 * k;
      frontLeg.kneeOffX = dirSign * 4.4 * k;
      frontLeg.footOffX = -dirSign * 3.8 * k;
      frontLeg.footOffY = -1.6 * k;
      backLeg.kneeOffX = dirSign * 2.2 * k;
      backLeg.footOffX = -dirSign * 5.2 * k;
      backLeg.footOffY = -1.2 * k;
      backArm = { elbOffX: -dirSign * 5.8, elbOffY: -2.0 * k, handOffX: -dirSign * 10.4, handOffY: -5.8 * k };
      frontArm = { elbOffX: dirSign * 5.8, elbOffY: -2.0 * k, handOffX: dirSign * 10.4, handOffY: -5.8 * k };
      break;
    }
    case 'celeb_jump_arms': {
      // Explosive aerial double fist-pump jump!
      const hop = Math.abs(Math.sin(timeSec * 6.8 + actor.slotIndex * 0.8));
      rootLift = hop * 6.8;
      bodyTilt = Math.sin(timeSec * 5.5 + actor.slotIndex) * 0.1;
      headPitch = -0.26;
      backArm = { elbOffX: -dirSign * 4.4, elbOffY: -5.2, handOffX: -dirSign * 5.8, handOffY: -12.6 - hop * 2.4 };
      frontArm = { elbOffX: dirSign * 4.6, elbOffY: -5.4, handOffX: dirSign * 6.0, handOffY: -13.0 - hop * 2.4 };
      backLeg.footOffY = -hop * 3.4;
      frontLeg.footOffY = -hop * 3.8;
      break;
    }
    case 'celeb_point_crowd': {
      // Pointing triumphantly toward the stands / sky with swagger!
      const pulse = Math.sin(timeSec * 5.6) * 0.6;
      rootLift = Math.max(0, pulse) * 1.8;
      torsoTwist = dirSign * 0.28;
      headPitch = -0.28;
      frontArm = { elbOffX: dirSign * 4.8, elbOffY: -4.4, handOffX: dirSign * 8.6, handOffY: -12.4 - pulse };
      backArm = { elbOffX: -dirSign * 4.2, elbOffY: 1.8, handOffX: -dirSign * 6.8, handOffY: 2.6 };
      break;
    }
    case 'celeb_embrace': {
      // Warm teammate embrace reaching arms forward into the huddle!
      const sway = Math.sin(timeSec * 7.2 + actor.slotIndex) * 0.12;
      rootLift = Math.abs(Math.sin(timeSec * 6.4 + actor.slotIndex)) * 2.2;
      bodyTilt = dirSign * 0.14 + sway;
      backArm = { elbOffX: dirSign * 2.2, elbOffY: 1.2, handOffX: dirSign * 6.4, handOffY: 0.4 };
      frontArm = { elbOffX: dirSign * 4.8, elbOffY: 0.8, handOffX: dirSign * 8.4, handOffY: -0.6 };
      break;
    }
    case 'celeb_group': {
      // Synchronized bouncing group celebration with waving skyward arms!
      const bounce = Math.abs(Math.sin(timeSec * 7.5 + actor.slotIndex * 0.7));
      rootLift = bounce * 4.2;
      torsoTwist = Math.sin(timeSec * 4.6 + actor.slotIndex) * 0.28;
      headPitch = -0.24;
      backArm = { elbOffX: -dirSign * 5.2, elbOffY: -3.6, handOffX: -dirSign * 8.8, handOffY: -10.2 - bounce * 1.6 };
      frontArm = { elbOffX: dirSign * 5.2, elbOffY: -3.6, handOffX: dirSign * 8.8, handOffY: -10.2 - bounce * 1.6 };
      break;
    }
    case 'celeb_disappoint': {
      // Hands clutching head in disbelief after a missed shot or woodwork hit!
      const w = Math.sin(p * Math.PI);
      crouchDrop = 1.8 * w;
      bodyTilt = dirSign * 0.12 * w;
      headPitch = 0.42 * w;
      backArm = { elbOffX: -dirSign * 4.8, elbOffY: -1.8 * w, handOffX: -dirSign * 1.8, handOffY: -6.8 * w };
      frontArm = { elbOffX: dirSign * 4.8, elbOffY: -1.8 * w, handOffX: dirSign * 1.8, handOffY: -6.8 * w };
      break;
    }
  }

  // Override if GK is actively holding the ball during open play
  if (actor.isGk && actor.hasBall && action !== 'gk_goal_kick' && action !== 'gk_throw') {
    ballInHands = true;
    backArm = { elbOffX: -dirSign * 3.4, elbOffY: 3.8, handOffX: -dirSign * 0.6, handOffY: 5.2 };
    frontArm = { elbOffX: dirSign * 3.4, elbOffY: 3.8, handOffX: dirSign * 0.6, handOffY: 5.2 };
  }

  return {
    rootLift,
    bodyTilt,
    crouchDrop,
    torsoTwist,
    headYaw,
    headPitch,
    hipSpread,
    backLeg,
    frontLeg,
    backArm,
    frontArm,
    ballInHands,
    activeAction: action,
    actionProgress: p,
  };
}

function blendPoses(a: SolvedPlayerPose, b: SolvedPlayerPose, t: number): SolvedPlayerPose {
  const k = smoothstep01(t);
  return {
    rootLift: lerp(a.rootLift, b.rootLift, k),
    bodyTilt: lerp(a.bodyTilt, b.bodyTilt, k),
    crouchDrop: lerp(a.crouchDrop, b.crouchDrop, k),
    torsoTwist: lerp(a.torsoTwist, b.torsoTwist, k),
    headYaw: lerp(a.headYaw, b.headYaw, k),
    headPitch: lerp(a.headPitch, b.headPitch, k),
    hipSpread: lerp(a.hipSpread, b.hipSpread, k),
    backLeg: {
      kneeOffX: lerp(a.backLeg.kneeOffX, b.backLeg.kneeOffX, k),
      kneeOffY: lerp(a.backLeg.kneeOffY, b.backLeg.kneeOffY, k),
      footOffX: lerp(a.backLeg.footOffX, b.backLeg.footOffX, k),
      footOffY: lerp(a.backLeg.footOffY, b.backLeg.footOffY, k),
      bootPitch: lerp(a.backLeg.bootPitch, b.backLeg.bootPitch, k),
    },
    frontLeg: {
      kneeOffX: lerp(a.frontLeg.kneeOffX, b.frontLeg.kneeOffX, k),
      kneeOffY: lerp(a.frontLeg.kneeOffY, b.frontLeg.kneeOffY, k),
      footOffX: lerp(a.frontLeg.footOffX, b.frontLeg.footOffX, k),
      footOffY: lerp(a.frontLeg.footOffY, b.frontLeg.footOffY, k),
      bootPitch: lerp(a.frontLeg.bootPitch, b.frontLeg.bootPitch, k),
    },
    backArm: {
      elbOffX: lerp(a.backArm.elbOffX, b.backArm.elbOffX, k),
      elbOffY: lerp(a.backArm.elbOffY, b.backArm.elbOffY, k),
      handOffX: lerp(a.backArm.handOffX, b.backArm.handOffX, k),
      handOffY: lerp(a.backArm.handOffY, b.backArm.handOffY, k),
    },
    frontArm: {
      elbOffX: lerp(a.frontArm.elbOffX, b.frontArm.elbOffX, k),
      elbOffY: lerp(a.frontArm.elbOffY, b.frontArm.elbOffY, k),
      handOffX: lerp(a.frontArm.handOffX, b.frontArm.handOffX, k),
      handOffY: lerp(a.frontArm.handOffY, b.frontArm.handOffY, k),
    },
    ballInHands: b.ballInHands,
    activeAction: b.activeAction,
    actionProgress: b.actionProgress,
  };
}

/**
 * Solves the final smoothly blended & inertially damped skeletal pose for any player or goalkeeper.
 */
export function solvePlayerPose(
  actor: AnimActorInput,
  dirSign: number,
  screenDiveTilt: number,
  timeSec: number,
  isCelebrating: boolean,
  isCallingForPass: boolean,
  shootCharge: number
): SolvedPlayerPose {
  const anim = actor.anim;
  let activeAction: AnimActionId = anim.actionDuration > 0 ? anim.action : anim.locomotion;

  // Hard fallbacks for injured / active slide / active dive / celebration / calling for pass
  if (actor.injured || actor.injuryDownTimer > 0) {
    activeAction = 'foul_fall_backward';
  } else if (actor.slideTimer > 0 && anim.actionDuration <= 0) {
    activeAction = 'def_slide_tackle';
  } else if (actor.diveTimer > 0 && !activeAction.startsWith('gk_dive_')) {
    activeAction = actor.diveDir < 0 ? 'gk_dive_left' : 'gk_dive_right';
  } else if (isCelebrating && anim.actionDuration <= 0 && !activeAction.startsWith('celeb_')) {
    activeAction = 'celeb_group';
  } else if (isCallingForPass && anim.actionDuration <= 0 && !actor.hasBall) {
    activeAction = 'idle_wait_pass';
  }

  const p =
    anim.actionDuration > 0
      ? clamp(anim.actionTime / Math.max(0.01, anim.actionDuration), 0, 1)
      : 0.5;

  const targetPose = evalSinglePose(
    activeAction,
    p,
    actor,
    dirSign,
    screenDiveTilt,
    timeSec,
    shootCharge
  );

  let solved = targetPose;
  if (anim.blend < 0.99 && anim.prevAction !== activeAction) {
    const prevPose = evalSinglePose(
      anim.prevAction,
      anim.prevActionProgress,
      actor,
      dirSign,
      screenDiveTilt,
      timeSec,
      0
    );
    solved = blendPoses(prevPose, targetPose, anim.blend);
  }

  // Subtle inertial smoothing on root/torso channels eliminates frame-to-frame micro-jitter
  const damp = activeAction.startsWith('gk_dive_') || activeAction === 'shot_bicycle' ? 0.52 : 0.36;
  anim.smoothRootY += (solved.rootLift - anim.smoothRootY) * damp;
  anim.smoothTilt += (solved.bodyTilt - anim.smoothTilt) * damp;
  anim.smoothCrouch += (solved.crouchDrop - anim.smoothCrouch) * damp;
  anim.smoothTwist += (solved.torsoTwist - anim.smoothTwist) * damp;

  solved.rootLift = anim.smoothRootY;
  solved.bodyTilt = anim.smoothTilt;
  solved.crouchDrop = anim.smoothCrouch;
  solved.torsoTwist = anim.smoothTwist;

  return solved;
}

/**
 * Computes natural referee gesture poses (running/walking, whistle to mouth, foul point,
 * penalty spot point, advantage two-arm sweep, yellow/red card raise, and added-time board).
 */
export function solveRefereePose(
  ref: {
    vx: number;
    vy: number;
    animPhase: number;
    cardTimer: number;
    gesture?: RefereeGestureId;
    gestureTimer?: number;
  },
  timeSec: number
): RefereePose {
  const speed = Math.hypot(ref.vx, ref.vy);
  const stride = speed > 0.35 ? Math.sin(ref.animPhase) * clamp(speed / 6.5, 0.35, 1.12) : 0;
  const lean = speed > 1.2 ? clamp(speed * 0.018, 0, 0.14) : 0;
  const g = ref.gesture ?? 'idle';
  const gActive = (ref.gestureTimer ?? 0) > 0;

  return {
    lean,
    stride,
    whistleArm: gActive && g === 'whistle' ? 1 : 0,
    pointArm: gActive && (g === 'point_foul' || g === 'goal_point') ? 1 : 0,
    penaltyPointArm: gActive && g === 'penalty_point' ? 1 : 0,
    addedTimeBoard: gActive && g === 'added_time' ? 1 : 0,
    advantageArms: gActive && g === 'advantage' ? 1 : 0,
    cardRaise: ref.cardTimer > 0 ? 1 : 0,
    headYaw: speed < 0.5 ? Math.sin(timeSec * 1.9) * 0.52 : 0,
  };
}
