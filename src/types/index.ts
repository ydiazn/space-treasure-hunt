/**
 * Visual channel specification for dichoptic rendering
 */
export type VisualChannel = 'LEFT' | 'RIGHT' | 'BOTH';

/**
 * Clinical eye designation
 */
export type Eye = 'LEFT' | 'RIGHT';

/**
 * Dichoptic presentation technology
 */
export type DichopticTechnology = 'ANAGLYPH';

/**
 * Anaglyph color channel mapping
 */
export type AnaglyphChannel = 'RED' | 'CYAN';

/**
 * Centralized Clinical & Dichoptic Configuration
 */
export interface ClinicalConfig {
  amblyopicEye: Eye;
  fellowEye: Eye;
}

export interface DichopticConfig {
  technology: DichopticTechnology;
  leftEyeChannel: AnaglyphChannel;
  rightEyeChannel: AnaglyphChannel;
  contrastBalancingEnabled: false;
  stereoDisparityEnabled: false;
}

export interface SessionSettings {
  trialsPerSession: number;
  targetsPerTrial: number;
}

export interface PlanetConfig {
  id: string;
  name: string;
  subtitle: string;
  theme: string;
  description: string;
  bgColor: number;
  targetsCount: number;
  clutterCount: number;
  accentColor: string;
  hasBoss?: boolean;
  enemyTypes?: string[];
  powerups?: string[];
}

export interface GameplaySettings {
  targetsPerPlanet: number;
  planets: PlanetConfig[];
}

export interface GameConfigType {
  clinical: ClinicalConfig;
  dichoptic: DichopticConfig;
  session: SessionSettings;
  gameplay: GameplaySettings;
  seed?: number;
}

/**
 * Telemetry Event Names
 */
export type TelemetryEventType =
  | 'SESSION_STARTED'
  | 'ANAGLYPH_CHECK_STARTED'
  | 'ANAGLYPH_CHECK_COMPLETED'
  | 'TRIAL_STARTED'
  | 'TARGET_SELECTED'
  | 'TRIAL_COMPLETED'
  | 'SESSION_COMPLETED'
  | 'PLANET_STARTED'
  | 'AREA_ENTERED'
  | 'NPC_INTERACTED'
  | 'OBJECT_INTERACTED'
  | 'OBJECTIVE_COMPLETED'
  | 'TREASURE_FOUND'
  | 'PLANET_COMPLETED'
  | 'PLANET_EXITED';

export interface TelemetryEvent {
  eventType: TelemetryEventType;
  timestamp: number;
  payload?: Record<string, unknown>;
}

/**
 * Target Data Model
 */
export interface TargetData {
  targetId: string;
  x: number;
  y: number;
  channel: VisualChannel;
  selected: boolean;
  selectionTime?: number;
  reactionTimeMs?: number;
  shapeType?: string;
}

/**
 * Trial Data Model
 */
export interface TrialData {
  trialId: number;
  startedAt: number;
  completedAt?: number;
  targets: TargetData[];
  correctSelections: number;
  incorrectSelections: number;
}

/**
 * Session Data Model
 */
export interface SessionData {
  sessionId: string;
  startedAt: number;
  completedAt?: number;
  trials: TrialData[];
  totalCorrect: number;
  totalIncorrect: number;
}
