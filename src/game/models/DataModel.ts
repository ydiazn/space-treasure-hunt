import { SessionData, TargetData, TrialData } from '../../types';
import { GameConfig } from '../config/GameConfig';
import { TelemetryService } from '../telemetry/TelemetryService';

export class SessionManager {
  private currentSession: SessionData | null = null;
  private currentTrialIndex: number = 0;
  private trialStartTime: number = 0;
  private telemetry = TelemetryService.getInstance();

  public startNewSession(): SessionData {
    const sessionId = `SESSION_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    this.currentSession = {
      sessionId,
      startedAt: Date.now(),
      trials: [],
      totalCorrect: 0,
      totalIncorrect: 0,
    };
    this.currentTrialIndex = 0;

    this.telemetry.record('SESSION_STARTED', {
      sessionId,
      amblyopicEye: GameConfig.clinical.amblyopicEye,
      fellowEye: GameConfig.clinical.fellowEye,
      trialsPerSession: GameConfig.session.trialsPerSession,
      targetsPerTrial: GameConfig.session.targetsPerTrial,
    });

    return this.currentSession;
  }

  public getCurrentSession(): SessionData | null {
    return this.currentSession;
  }

  public getCurrentTrialIndex(): number {
    return this.currentTrialIndex;
  }

  public startNextTrial(targets: TargetData[]): TrialData | null {
    if (!this.currentSession) return null;

    this.currentTrialIndex++;
    this.trialStartTime = Date.now();

    const trial: TrialData = {
      trialId: this.currentTrialIndex,
      startedAt: this.trialStartTime,
      targets: targets.map((t) => ({ ...t })),
      correctSelections: 0,
      incorrectSelections: 0,
    };

    this.currentSession.trials.push(trial);

    this.telemetry.record('TRIAL_STARTED', {
      sessionId: this.currentSession.sessionId,
      trialId: trial.trialId,
      targetCount: targets.length,
    });

    return trial;
  }

  public getCurrentTrial(): TrialData | null {
    if (!this.currentSession || this.currentSession.trials.length === 0) return null;
    return this.currentSession.trials[this.currentSession.trials.length - 1];
  }

  public recordTargetSelection(
    targetId: string,
    isCorrect: boolean
  ): { target: TargetData | null; reactionTimeMs: number; trialCompleted: boolean } {
    const trial = this.getCurrentTrial();
    const now = Date.now();
    const reactionTimeMs = now - this.trialStartTime;

    if (!trial || !this.currentSession) {
      return { target: null, reactionTimeMs, trialCompleted: false };
    }

    let selectedTarget: TargetData | null = null;

    if (isCorrect) {
      trial.correctSelections++;
      this.currentSession.totalCorrect++;

      const found = trial.targets.find((t) => t.targetId === targetId);
      if (found) {
        found.selected = true;
        found.selectionTime = now;
        found.reactionTimeMs = reactionTimeMs;
        selectedTarget = found;
      }
    } else {
      trial.incorrectSelections++;
      this.currentSession.totalIncorrect++;
    }

    this.telemetry.record('TARGET_SELECTED', {
      sessionId: this.currentSession.sessionId,
      trialId: trial.trialId,
      targetId,
      correct: isCorrect,
      reactionTimeMs,
    });

    // Check if all targets found
    const allFound = trial.targets.every((t) => t.selected);
    if (allFound && isCorrect) {
      trial.completedAt = now;
      this.telemetry.record('TRIAL_COMPLETED', {
        sessionId: this.currentSession.sessionId,
        trialId: trial.trialId,
        durationMs: now - trial.startedAt,
        correctSelections: trial.correctSelections,
        incorrectSelections: trial.incorrectSelections,
      });

      // Check if session completed
      if (this.currentTrialIndex >= GameConfig.session.trialsPerSession) {
        this.currentSession.completedAt = now;
        this.telemetry.record('SESSION_COMPLETED', {
          sessionId: this.currentSession.sessionId,
          totalDurationMs: now - this.currentSession.startedAt,
          totalCorrect: this.currentSession.totalCorrect,
          totalIncorrect: this.currentSession.totalIncorrect,
          totalTrials: this.currentSession.trials.length,
        });
      }
    }

    return {
      target: selectedTarget,
      reactionTimeMs,
      trialCompleted: allFound,
    };
  }

  public isSessionCompleted(): boolean {
    if (!this.currentSession) return false;
    return !!this.currentSession.completedAt;
  }
}
