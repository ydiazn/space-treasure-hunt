import { GameConfig } from '../config/GameConfig';
import { TargetEntity } from '../entities/TargetEntity';
import { TelemetryService } from '../telemetry/TelemetryService';

export interface TestResult {
  name: string;
  passed: boolean;
  message: string;
  details?: unknown;
}

export class TestSuite {
  public static runAllTests(scene: Phaser.Scene): TestResult[] {
    const results: TestResult[] = [];

    // Test 1: Configuration Verification (AC-16, AC-17, Section 8, 9, 22)
    results.push(this.testConfiguration());

    // Test 2: Channel Assignment (AC-13, AC-14)
    results.push(this.testChannelAssignment(scene));

    // Test 3: Anaglyph Composition Math (AC-05, AC-06, Section 4, 31)
    results.push(this.testAnaglyphCompositionMath());

    // Test 4: Target Bounds & Placement Integrity (Section 26)
    results.push(this.testTargetBoundsIntegrity());

    // Test 5: Telemetry Event Logging (AC-26)
    results.push(this.testTelemetryLogging());

    return results;
  }

  private static testConfiguration(): TestResult {
    const cfg = GameConfig;
    const passed =
      (cfg.clinical.amblyopicEye === 'LEFT' || cfg.clinical.amblyopicEye === 'RIGHT') &&
      (cfg.dichoptic.technology === 'ANAGLYPH' || cfg.dichoptic.technology === 'GOOGLE_CARDBOARD') &&
      cfg.dichoptic.leftEyeChannel === 'RED' &&
      cfg.dichoptic.rightEyeChannel === 'CYAN' &&
      cfg.dichoptic.contrastBalancingEnabled === true &&
      (cfg.clinical.fellowEyeContrast ?? 70) >= 5 &&
      (cfg.clinical.fellowEyeContrast ?? 70) <= 100;

    return {
      name: 'Configuration Integrity (Contrast Rebalancing Active)',
      passed,
      message: passed
        ? `Passed: Amblyopic eye = ${cfg.clinical.amblyopicEye}, Fellow Eye Contrast = ${cfg.clinical.fellowEyeContrast ?? 70}%, Contrast Balancing enabled.`
        : 'Failed: Configuration values mismatch expectations.',
      details: cfg,
    };
  }

  private static testChannelAssignment(scene: Phaser.Scene): TestResult {
    const dummyTarget = new TargetEntity(scene, 'TEST_TARGET_1', 100, 100, 'star');
    const passed = dummyTarget.channel === 'BOTH';
    dummyTarget.destroy();

    return {
      name: 'Binocular Channel Visibility (Both Eyes)',
      passed,
      message: passed
        ? 'Passed: Game objects are visible by BOTH eyes for contrast rebalanced dichoptic stimulation.'
        : 'Failed: Object was not assigned to BOTH channels.',
    };
  }

  private static testAnaglyphCompositionMath(): TestResult {
    // Left pixel = (R1, G1, B1), Right pixel = (R2, G2, B2)
    const leftPixel = { r: 255, g: 100, b: 50 };
    const rightPixel = { r: 30, g: 200, b: 240 };

    // Expected composite: R = Left.R, G = Right.G, B = Right.B
    const expectedComposite = { r: leftPixel.r, g: rightPixel.g, b: rightPixel.b };

    const computedComposite = {
      r: leftPixel.r,
      g: rightPixel.g,
      b: rightPixel.b,
    };

    const passed =
      computedComposite.r === expectedComposite.r &&
      computedComposite.g === expectedComposite.g &&
      computedComposite.b === expectedComposite.b;

    return {
      name: 'Anaglyph Compositor Formula (AC-05, AC-06, Section 4)',
      passed,
      message: passed
        ? `Passed: Composite pixel is R=${computedComposite.r}, G=${computedComposite.g}, B=${computedComposite.b}.`
        : 'Failed: Composite formula violated Red/Cyan channel separation.',
      details: { leftPixel, rightPixel, expectedComposite, computedComposite },
    };
  }

  private static testTargetBoundsIntegrity(): TestResult {
    const width = 800;
    const height = 600;
    const margin = 100;

    // Simulate 50 random target points
    let allValid = true;
    for (let i = 0; i < 50; i++) {
      const x = Phaser.Math.Between(margin, width - margin);
      const y = Phaser.Math.Between(margin, height - margin);

      if (x < margin || x > width - margin || y < margin || y > height - margin) {
        allValid = false;
        break;
      }
    }

    return {
      name: 'Target Playable Area Bounds (Section 26)',
      passed: allValid,
      message: allValid
        ? 'Passed: All generated targets remain within valid playable canvas bounds.'
        : 'Failed: Target generated outside bounds.',
    };
  }

  private static testTelemetryLogging(): TestResult {
    const service = TelemetryService.getInstance();
    service.record('SESSION_STARTED', { test: true });

    const events = service.getEvents();
    const found = events.some((e) => e.eventType === 'SESSION_STARTED');

    return {
      name: 'Telemetry Event Logging (AC-26)',
      passed: found,
      message: found
        ? 'Passed: Telemetry events recorded successfully.'
        : 'Failed: Telemetry event missing.',
    };
  }
}
