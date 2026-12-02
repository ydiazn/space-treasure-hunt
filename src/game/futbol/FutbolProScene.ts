import {
  CAMERA_CONFIGS,
  CameraConfig,
  CameraMode,
  PITCH_H,
  PITCH_W,
  PreferredFoot,
} from './futbolData';
import type { MatchInput, MatchRuntimeState } from './futbolEngine';

export interface CameraView {
  width: number;
  height: number;
  camX: number;
  camY: number;
  horizonY: number;
  pitchTopY: number;
  pitchBottomY: number;
  scaleXBase: number;
  mode: CameraMode;
  spotX: number;
  spotY: number;
  fwdX: number;
  fwdY: number;
  rightX: number;
  rightY: number;
  camBack: number;
  camHeight: number;
  focalH: number;
  focalV: number;
  blendFrom?: CameraView;
  blendT?: number;
}

export interface CameraMutableState {
  cameraX: number;
  cameraY: number;
  cameraMode: CameraMode;
  prevCameraMode: CameraMode;
  cameraTransition: number;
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
  cameraZoom: number;
  cameraAimX: number;
  cameraAimY: number;
  cameraCurve: number;
  gkDiveChoice: -1 | 0 | 1 | null;
}

export interface CameraTransitionOptions {
  spotX?: number;
  spotY?: number;
  goalX?: number;
  lateral?: number;
  immediate?: boolean;
}

export interface BehindBallTarget {
  mode: 'free_kick' | 'penalty';
  spotX: number;
  spotY: number;
  goalX: number;
  preferredFoot?: PreferredFoot;
  lateralOverride?: number;
  immediate?: boolean;
}

export interface GoalFocusBasis {
  effSpotX: number;
  effSpotY: number;
  fwdX: number;
  fwdY: number;
  rightX: number;
  rightY: number;
  goalCenterX: number;
  goalCenterY: number;
  lateralOffset: number;
}

/**
 * Dedicated camera system for FutbolProScene.
 * Handles smooth cinematic transitions to behind-the-ball perspectives on fouls,
 * lateral camera displacement around the ball/kicker/wall, and automatic goal focusing.
 */
export class FutbolCameraSystem {
  static readonly TRANSITION_SPEED = 2.1;
  static readonly MAX_LATERAL_OFFSET = 3.2;
  static readonly CONFIGS: Record<CameraMode, CameraConfig> = CAMERA_CONFIGS;

  static smoothstep01(t: number): number {
    const x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
  }

  /**
   * Calculates lateral camera offset behind the ball so the kicker, defensive wall,
   * goalkeeper, and target goal remain unobstructed even near pitch sidelines.
   */
  computeBehindBallLateralOffset(
    spotX: number,
    spotY: number,
    goalX: number,
    preferredFoot?: PreferredFoot,
    mode: 'free_kick' | 'penalty' = 'free_kick'
  ): number {
    const baseMagnitude =
      mode === 'penalty'
        ? CAMERA_CONFIGS.penalty.lateralOffset
        : CAMERA_CONFIGS.free_kick.lateralOffset;

    const dx = goalX - spotX;
    const dy = PITCH_H * 0.5 - spotY;
    const len = Math.max(0.001, Math.hypot(dx, dy));
    const uRightY = dx / len;

    // Default side sits opposite the kicker's planting shoulder for clear ball + goal sightline
    let sign = preferredFoot === 'Izq' ? 1 : -1;

    // Keep camera inside touchlines if foul occurred near top/bottom sidelines
    const candidateLateral = sign * baseMagnitude;
    const projectedY = spotY + uRightY * candidateLateral;
    if (projectedY < 5.5 || projectedY > PITCH_H - 5.5) {
      sign = -sign;
    }

    return sign * baseMagnitude;
  }

  /**
   * Computes camera anchor shifted laterally behind the ball and orients forward/right
   * unit vectors directly toward the center of the target goal.
   */
  computeGoalFocusBasis(
    spotX: number,
    spotY: number,
    goalX: number,
    lateralOffset: number
  ): GoalFocusBasis {
    const goalCenterX = goalX;
    const goalCenterY = PITCH_H * 0.5;

    const baseDx = goalCenterX - spotX;
    const baseDy = goalCenterY - spotY;
    const baseLen = Math.max(0.001, Math.hypot(baseDx, baseDy));
    const uFwdX = baseDx / baseLen;
    const uFwdY = baseDy / baseLen;
    const uRightX = -uFwdY;
    const uRightY = uFwdX;

    // Displace camera laterally relative to the ball-to-goal line
    const effSpotX = spotX + uRightX * lateralOffset;
    const effSpotY = spotY + uRightY * lateralOffset;

    // Re-focus camera forward axis directly onto the center of the goalmouth
    const lookDx = goalCenterX - effSpotX;
    const lookDy = goalCenterY - effSpotY;
    const lookLen = Math.max(0.001, Math.hypot(lookDx, lookDy));
    const fwdX = lookDx / lookLen;
    const fwdY = lookDy / lookLen;
    const rightX = -fwdY;
    const rightY = fwdX;

    return {
      effSpotX,
      effSpotY,
      fwdX,
      fwdY,
      rightX,
      rightY,
      goalCenterX,
      goalCenterY,
      lateralOffset,
    };
  }

  /**
   * Transitions smoothly between any two camera modes while preserving the previous view
   * for cubic interpolation.
   */
  transitionToMode(
    state: CameraMutableState,
    nextMode: CameraMode,
    opts?: CameraTransitionOptions
  ): void {
    const spotChanged =
      opts?.spotX !== undefined &&
      (Math.abs(opts.spotX - state.cameraSpotX) > 0.5 ||
        Math.abs((opts.spotY ?? state.cameraSpotY) - state.cameraSpotY) > 0.5);

    if (state.cameraMode !== nextMode || spotChanged) {
      state.prevCameraMode = state.cameraMode;
      state.prevCameraX = state.cameraX;
      state.prevCameraY = state.cameraY;
      state.prevCameraSpotX = state.cameraSpotX;
      state.prevCameraSpotY = state.cameraSpotY;
      state.prevCameraGoalX = state.cameraGoalX;
      state.prevCameraLateral = state.cameraLateral;
      state.prevCameraZoom = state.cameraZoom;
      state.cameraTransition = opts?.immediate ? 1 : 0;
    }

    state.cameraMode = nextMode;
    state.cameraZoom = 0;
    if (opts?.spotX !== undefined) state.cameraSpotX = opts.spotX;
    if (opts?.spotY !== undefined) state.cameraSpotY = opts.spotY;
    if (opts?.goalX !== undefined) state.cameraGoalX = opts.goalX;
    if (opts?.lateral !== undefined) state.cameraLateral = opts.lateral;
    else if (nextMode === 'broadcast') state.cameraLateral = 0;
  }

  /**
   * Activates the cinematic "detrás del balón" perspective when a foul generates a
   * free kick or penalty, applying lateral offset and locking focus onto the target goal.
   */
  transitionToBehindBall(state: CameraMutableState, target: BehindBallTarget): void {
    const lateral =
      target.lateralOverride ??
      this.computeBehindBallLateralOffset(
        target.spotX,
        target.spotY,
        target.goalX,
        target.preferredFoot,
        target.mode
      );

    state.cameraCurve = 0;
    state.gkDiveChoice = null;
    state.cameraHoldTimer = 0;
    state.cameraAimX = 0;
    state.cameraAimY = target.mode === 'penalty' ? 0.16 : 0.34;

    this.transitionToMode(state, target.mode, {
      spotX: target.spotX,
      spotY: target.spotY,
      goalX: target.goalX,
      lateral,
      immediate: target.immediate,
    });
  }

  transitionToGoalkeeper(
    state: CameraMutableState,
    opts: { gkX: number; spotX: number; immediate?: boolean }
  ): void {
    state.cameraCurve = 0;
    state.gkDiveChoice = null;
    state.cameraHoldTimer = 0;
    state.cameraAimX = 0;
    state.cameraAimY = 0.16;

    this.transitionToMode(state, 'goalkeeper', {
      spotX: opts.gkX,
      spotY: PITCH_H * 0.5,
      goalX: opts.spotX,
      lateral: CAMERA_CONFIGS.goalkeeper.lateralOffset,
      immediate: opts.immediate,
    });
  }

  transitionToReplay(state: CameraMutableState, replayGoalX: number): void {
    const isRightGoal = replayGoalX > PITCH_W * 0.5;
    this.transitionToMode(state, 'replay', {
      spotX: isRightGoal ? PITCH_W - 18.5 : 18.5,
      spotY: PITCH_H * 0.5,
      goalX: isRightGoal ? PITCH_W : 0,
      lateral: isRightGoal ? -4.8 : 4.8,
    });
  }

  transitionToBroadcast(state: CameraMutableState, immediate = false): void {
    this.transitionToMode(state, 'broadcast', { immediate });
  }

  /**
   * Adjusts lateral camera displacement behind the ball while preserving goal focus.
   */
  shiftLateralOffset(state: CameraMutableState, delta: number): number {
    const next = Math.max(
      -FutbolCameraSystem.MAX_LATERAL_OFFSET,
      Math.min(FutbolCameraSystem.MAX_LATERAL_OFFSET, state.cameraLateral + delta)
    );
    state.cameraLateral = next;
    return next;
  }

  /**
   * Advances smooth camera transitions and pre-shot zoom push-in.
   */
  updateTransition(
    state: CameraMutableState,
    dt: number,
    isSetPieceActive: boolean
  ): void {
    if (state.cameraTransition < 1) {
      state.cameraTransition = Math.min(
        1,
        state.cameraTransition + dt * FutbolCameraSystem.TRANSITION_SPEED
      );
    }
    if (
      isSetPieceActive &&
      (state.cameraMode === 'penalty' || state.cameraMode === 'goalkeeper')
    ) {
      state.cameraZoom = Math.min(1, state.cameraZoom + dt * 0.32);
    }
  }

  buildSingleView(
    mode: CameraMode,
    spotX: number,
    spotY: number,
    goalX: number,
    lateral: number,
    zoom: number,
    camX: number,
    camY: number,
    width: number,
    height: number
  ): CameraView {
    const cfg = CAMERA_CONFIGS[mode];
    const pitchTopY = Math.round(height * cfg.pitchTopRatio);
    const pitchSpanH = height - pitchTopY;
    const isPortraitPhone = width < height;
    const effectiveScaleXBase = isPortraitPhone
      ? Math.max(width / 46, height / 82)
      : width / 80;

    const focus = this.computeGoalFocusBasis(spotX, spotY, goalX, lateral);

    const zClamped = Math.max(0, Math.min(1, zoom));
    const camBack = Math.max(1.8, cfg.camBack - (cfg.zoomPushBack ?? 0) * zClamped);
    const camHeight = Math.max(1.4, cfg.camHeight - (cfg.zoomPushHeight ?? 0) * zClamped);

    const baseFocalH = isPortraitPhone
      ? Math.min(width * 1.18, Math.max(width * 0.96, height * 0.56))
      : width;
    const focalH = baseFocalH * cfg.focalHMult * (1 + zClamped * 0.08);
    const focalV = pitchSpanH * cfg.focalVMult * (1 + zClamped * 0.05);

    return {
      width,
      height,
      camX,
      camY,
      horizonY: pitchTopY - 28,
      pitchTopY,
      pitchBottomY: height,
      scaleXBase: effectiveScaleXBase,
      mode,
      spotX: focus.effSpotX,
      spotY: focus.effSpotY,
      fwdX: focus.fwdX,
      fwdY: focus.fwdY,
      rightX: focus.rightX,
      rightY: focus.rightY,
      camBack,
      camHeight,
      focalH,
      focalV,
    };
  }

  buildFrameView(
    state: CameraMutableState,
    width: number,
    height: number,
    shakeX = 0,
    shakeY = 0
  ): CameraView {
    const targetView = this.buildSingleView(
      state.cameraMode,
      state.cameraSpotX,
      state.cameraSpotY,
      state.cameraGoalX,
      state.cameraLateral,
      state.cameraZoom,
      state.cameraX + shakeX,
      state.cameraY + shakeY,
      width,
      height
    );

    const blendT = FutbolCameraSystem.smoothstep01(state.cameraTransition);
    if (state.cameraTransition < 0.999) {
      const prevView = this.buildSingleView(
        state.prevCameraMode,
        state.prevCameraSpotX,
        state.prevCameraSpotY,
        state.prevCameraGoalX,
        state.prevCameraLateral,
        state.prevCameraZoom,
        state.prevCameraX + shakeX,
        state.prevCameraY + shakeY,
        width,
        height
      );
      const blendedPitchTopY = Math.round(
        prevView.pitchTopY + (targetView.pitchTopY - prevView.pitchTopY) * blendT
      );
      return {
        ...targetView,
        pitchTopY: blendedPitchTopY,
        horizonY: blendedPitchTopY - 28,
        blendFrom: prevView,
        blendT,
      };
    }

    return targetView;
  }

  static getSinglePointDepth(wx: number, wy: number, view: CameraView): number {
    if (view.mode === 'broadcast') return 100;
    return (wx - view.spotX) * view.fwdX + (wy - view.spotY) * view.fwdY + view.camBack;
  }

  static getPointDepth(wx: number, wy: number, view: CameraView): number {
    if (view.blendFrom && view.blendT !== undefined && view.blendT < 0.999) {
      const d1 = FutbolCameraSystem.getSinglePointDepth(wx, wy, view.blendFrom);
      const d2 = FutbolCameraSystem.getSinglePointDepth(wx, wy, view);
      return d1 + (d2 - d1) * view.blendT;
    }
    return FutbolCameraSystem.getSinglePointDepth(wx, wy, view);
  }

  static projectSinglePoint(
    wx: number,
    wy: number,
    wz: number,
    view: CameraView
  ): { sx: number; sy: number; scale: number; depth: number } {
    if (view.mode !== 'broadcast') {
      const relX = wx - view.spotX;
      const relY = wy - view.spotY;
      const depth = relX * view.fwdX + relY * view.fwdY + view.camBack;
      const lateral = relX * view.rightX + relY * view.rightY;
      const safeDepth = Math.max(1.15, depth);
      const sx = view.width * 0.5 + (lateral / safeDepth) * view.focalH;
      const sy = view.pitchTopY + ((view.camHeight - wz) / safeDepth) * view.focalV;
      const sDesired = (0.052 * view.focalV) / safeDepth;
      const scale = sDesired / (view.scaleXBase / 9.0);
      return { sx, sy, scale, depth };
    }

    const relY = wy - view.camY;
    const relX = wx - view.camX;
    const vNorm = wy / PITCH_H;
    const persp = 0.78 + vNorm * 0.36;

    const pitchSpanH = view.pitchBottomY - view.pitchTopY;
    const centerScreenY = view.pitchTopY + pitchSpanH * 0.48;
    const pixelsPerMeterY = (pitchSpanH / 63) * (0.86 + vNorm * 0.24);
    const sy =
      centerScreenY +
      relY * pixelsPerMeterY -
      wz * view.scaleXBase * persp * 0.92;

    const sx = view.width * 0.5 + relX * view.scaleXBase * persp;
    return { sx, sy, scale: persp, depth: 50 + wy };
  }

  static projectPoint(
    wx: number,
    wy: number,
    wz: number,
    view: CameraView
  ): { sx: number; sy: number; scale: number; depth: number } {
    if (view.blendFrom && view.blendT !== undefined && view.blendT < 0.999) {
      const a = FutbolCameraSystem.projectSinglePoint(wx, wy, wz, view.blendFrom);
      const b = FutbolCameraSystem.projectSinglePoint(wx, wy, wz, view);
      const t = view.blendT;
      return {
        sx: a.sx + (b.sx - a.sx) * t,
        sy: a.sy + (b.sy - a.sy) * t,
        scale: a.scale + (b.scale - a.scale) * t,
        depth: a.depth + (b.depth - a.depth) * t,
      };
    }
    return FutbolCameraSystem.projectSinglePoint(wx, wy, wz, view);
  }

  static getEffectivePerspectiveWeight(view: CameraView): number {
    if (!view.blendFrom || view.blendT === undefined || view.blendT >= 0.999) {
      return view.mode === 'broadcast' ? 0 : 1;
    }
    const wA = view.blendFrom.mode === 'broadcast' ? 0 : 1;
    const wB = view.mode === 'broadcast' ? 0 : 1;
    return wA + (wB - wA) * view.blendT;
  }

  static clipSegmentNearPlane(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    view: CameraView,
    minDepth = 1.45
  ): [number, number, number, number] | null {
    if (view.mode === 'broadcast' && (!view.blendFrom || view.blendFrom.mode === 'broadcast')) {
      return [x1, y1, x2, y2];
    }
    const perspWeight = FutbolCameraSystem.getEffectivePerspectiveWeight(view);
    if (perspWeight < 0.6) return [x1, y1, x2, y2];

    const d1 = FutbolCameraSystem.getPointDepth(x1, y1, view) - minDepth;
    const d2 = FutbolCameraSystem.getPointDepth(x2, y2, view) - minDepth;
    if (d1 < 0 && d2 < 0) return null;
    if (d1 >= 0 && d2 >= 0) return [x1, y1, x2, y2];
    const t = d1 / (d1 - d2);
    const ix = x1 + (x2 - x1) * t;
    const iy = y1 + (y2 - y1) * t;
    return d1 < 0 ? [ix, iy, x2, y2] : [x1, y1, ix, iy];
  }

  static clipPolygonNearPlane(
    poly: Array<{ x: number; y: number }>,
    view: CameraView,
    minDepth = 1.45
  ): Array<{ x: number; y: number }> {
    if (view.mode === 'broadcast' && (!view.blendFrom || view.blendFrom.mode === 'broadcast')) {
      return poly;
    }
    const perspWeight = FutbolCameraSystem.getEffectivePerspectiveWeight(view);
    if (perspWeight < 0.6) return poly;

    const out: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const da = FutbolCameraSystem.getPointDepth(a.x, a.y, view) - minDepth;
      const db = FutbolCameraSystem.getPointDepth(b.x, b.y, view) - minDepth;
      if (da >= 0 && db >= 0) {
        out.push(b);
      } else if (da >= 0 && db < 0) {
        const t = da / (da - db);
        out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      } else if (da < 0 && db >= 0) {
        const t = da / (da - db);
        out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
        out.push(b);
      }
    }
    return out;
  }
}

export const futbolCameraSystem = new FutbolCameraSystem();

/**
 * Scene controller encapsulating match simulation state and the FutbolCameraSystem
 * for cinematic foul/behind-the-ball camera transitions and live match rendering.
 */
export class FutbolProScene {
  static readonly CameraSystem = FutbolCameraSystem;
  public readonly cameraSystem: FutbolCameraSystem;
  public readonly state: MatchRuntimeState;

  constructor(
    state: MatchRuntimeState,
    cameraSystem: FutbolCameraSystem = futbolCameraSystem
  ) {
    this.state = state;
    this.cameraSystem = cameraSystem;
  }

  getCameraMode(): CameraMode {
    return this.state.cameraMode;
  }

  transitionToBehindBall(target: BehindBallTarget): void {
    this.cameraSystem.transitionToBehindBall(this.state, target);
  }

  transitionToGoalkeeper(gkX: number, spotX: number): void {
    this.cameraSystem.transitionToGoalkeeper(this.state, { gkX, spotX });
  }

  transitionToReplay(goalX: number): void {
    this.cameraSystem.transitionToReplay(this.state, goalX);
  }

  transitionToBroadcast(immediate = false): void {
    this.cameraSystem.transitionToBroadcast(this.state, immediate);
  }

  shiftCameraLateral(delta: number): number {
    return this.cameraSystem.shiftLateralOffset(this.state, delta);
  }

  buildCameraView(width: number, height: number): CameraView {
    return this.cameraSystem.buildFrameView(this.state, width, height);
  }

  step(
    input: MatchInput,
    dt: number,
    stepFn: (state: MatchRuntimeState, input: MatchInput, dt: number) => void
  ): void {
    stepFn(this.state, input, dt);
  }

  render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    timeSec: number,
    renderFn: (
      ctx: CanvasRenderingContext2D,
      state: MatchRuntimeState,
      width: number,
      height: number,
      timeSec: number
    ) => void
  ): void {
    renderFn(ctx, this.state, width, height, timeSec);
  }

  renderMinimap(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    minimapFn: (
      ctx: CanvasRenderingContext2D,
      state: MatchRuntimeState,
      width: number,
      height: number
    ) => void
  ): void {
    minimapFn(ctx, this.state, width, height);
  }
}
