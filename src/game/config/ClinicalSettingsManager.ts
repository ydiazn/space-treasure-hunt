import { GameConfig } from './GameConfig';
import { Eye, DichopticTechnology, AnaglyphVariant } from '../../types';

type SettingsChangeListener = () => void;

export class ClinicalSettingsManager {
  private static listeners: Set<SettingsChangeListener> = new Set();

  public static subscribe(listener: SettingsChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public static notify(): void {
    this.listeners.forEach((fn) => fn());
  }

  public static setAmblyopicEye(eye: Eye): void {
    GameConfig.clinical.amblyopicEye = eye;
    GameConfig.clinical.fellowEye = eye === 'LEFT' ? 'RIGHT' : 'LEFT';
    this.notify();
  }

  public static setFellowEyeContrast(contrastPercent: number): void {
    // Clamp contrast strictly between 5% and 100%
    const clamped = Math.max(5, Math.min(100, Math.round(contrastPercent)));
    GameConfig.clinical.fellowEyeContrast = clamped;
    this.notify();
  }

  public static setDichopticTechnology(tech: DichopticTechnology): void {
    GameConfig.dichoptic.technology = tech;
    this.notify();
  }

  public static setAnaglyphVariant(variant: AnaglyphVariant): void {
    GameConfig.dichoptic.anaglyphVariant = variant;
    this.notify();
  }

  public static setStereoDisparityEnabled(enabled: boolean): void {
    GameConfig.dichoptic.stereoDisparityEnabled = enabled;
    this.notify();
  }

  public static getSettings() {
    return {
      amblyopicEye: GameConfig.clinical.amblyopicEye,
      fellowEye: GameConfig.clinical.fellowEye,
      fellowEyeContrast: GameConfig.clinical.fellowEyeContrast ?? 70,
      technology: GameConfig.dichoptic.technology,
      anaglyphVariant: GameConfig.dichoptic.anaglyphVariant ?? 'FULL_COLOR',
      stereoDisparityEnabled: GameConfig.dichoptic.stereoDisparityEnabled ?? false,
    };
  }
}
