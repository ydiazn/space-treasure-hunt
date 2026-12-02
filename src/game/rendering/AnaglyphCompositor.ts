import Phaser from 'phaser';
import { GameConfig } from '../config/GameConfig';
import { ClinicalSettingsManager } from '../config/ClinicalSettingsManager';

export type CompositorViewMode = 'ANAGLYPH' | 'LEFT_ONLY' | 'RIGHT_ONLY' | 'DIAGNOSTIC_SPLIT';

export class AnaglyphGrayscalePipeline extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  constructor(game: Phaser.Game) {
    super({
      game,
      name: 'AnaglyphGrayscalePipeline',
      fragShader: `
        precision mediump float;
        uniform sampler2D uMainSampler;
        varying vec2 outTexCoord;

        void main() {
          vec4 color = texture2D(uMainSampler, outTexCoord);
          float luma = dot(color.rgb, vec3(0.299, 0.587, 0.114));
          gl_FragColor = vec4(vec3(luma), color.a);
        }
      `
    });
  }
}

export class AnaglyphCompositor {
  private scene: Phaser.Scene;
  private leftImageSprite: Phaser.GameObjects.Image;
  private rightImageSprite: Phaser.GameObjects.Image;
  private cardboardDivider: Phaser.GameObjects.Graphics;
  
  // Diagnostic split view elements
  private leftDiagnosticSprite: Phaser.GameObjects.Image;
  private rightDiagnosticSprite: Phaser.GameObjects.Image;
  private diagnosticContainer: Phaser.GameObjects.Container;
  private diagnosticText: Phaser.GameObjects.Text;

  private viewMode: CompositorViewMode = 'ANAGLYPH';
  private width: number;
  private height: number;
  private unsubscribeSettings: () => void;

  constructor(
    scene: Phaser.Scene,
    leftRT: Phaser.GameObjects.RenderTexture,
    rightRT: Phaser.GameObjects.RenderTexture,
    width: number,
    height: number
  ) {
    this.scene = scene;
    this.width = width;
    this.height = height;

    // Create Left Eye Sprite
    this.leftImageSprite = scene.add.image(width / 2, height / 2, leftRT.texture);
    this.leftImageSprite.setDepth(100);
    this.leftImageSprite.setScrollFactor(0);

    // Create Right Eye Sprite
    this.rightImageSprite = scene.add.image(width / 2, height / 2, rightRT.texture);
    this.rightImageSprite.setBlendMode(Phaser.BlendModes.ADD);
    this.rightImageSprite.setDepth(101);
    this.rightImageSprite.setScrollFactor(0);

    // Google Cardboard Center Alignment Divider
    this.cardboardDivider = scene.add.graphics();
    this.cardboardDivider.setDepth(150);
    this.cardboardDivider.setScrollFactor(0);

    // Diagnostic Split View elements
    this.leftDiagnosticSprite = scene.add.image(width * 0.25, height * 0.5, leftRT.texture);
    this.leftDiagnosticSprite.setDisplaySize(width * 0.45, height * 0.45);

    this.rightDiagnosticSprite = scene.add.image(width * 0.75, height * 0.5, rightRT.texture);
    this.rightDiagnosticSprite.setDisplaySize(width * 0.45, height * 0.45);

    this.diagnosticText = scene.add.text(
      width / 2,
      height * 0.15,
      'DEVELOPMENT DIAGNOSTIC MODE\nLeft Eye Source | Right Eye Source',
      {
        fontSize: '16px',
        color: '#f8fafc',
        backgroundColor: '#0f172a',
        padding: { x: 12, y: 6 },
        align: 'center',
      }
    ).setOrigin(0.5);

    this.diagnosticContainer = scene.add.container(0, 0, [
      this.leftDiagnosticSprite,
      this.rightDiagnosticSprite,
      this.diagnosticText,
    ]);
    this.diagnosticContainer.setDepth(200);
    this.diagnosticContainer.setScrollFactor(0);
    this.diagnosticContainer.setVisible(false);

    // Subscribe to immediate real-time clinical setting changes
    this.unsubscribeSettings = ClinicalSettingsManager.subscribe(() => {
      this.updateContrast();
    });

    this.applyViewMode(this.viewMode);
  }

  public updateContrast(): void {
    this.applyViewMode(this.viewMode);
  }

  public setViewMode(mode: CompositorViewMode): void {
    this.viewMode = mode;
    this.applyViewMode(mode);
  }

  public getViewMode(): CompositorViewMode {
    return this.viewMode;
  }

  private applyViewMode(mode: CompositorViewMode): void {
    const amblyopicEye = GameConfig.clinical.amblyopicEye;
    const fellowContrast = GameConfig.clinical.fellowEyeContrast ?? 70;
    const factor = Math.max(0.05, Math.min(1.0, fellowContrast / 100));
    const fellowVal = Math.round(255 * factor);
    const technology = GameConfig.dichoptic.technology;
    const variant = GameConfig.dichoptic.anaglyphVariant ?? 'FULL_COLOR';
    const isWebGL = this.scene.renderer && this.scene.renderer.type === Phaser.WEBGL;

    // Manage Grayscale PostFX pipelines for Anaglyph variants (Half-Color / Monochrome)
    if (isWebGL && technology === 'ANAGLYPH') {
      this.leftImageSprite.resetPostPipeline();
      this.rightImageSprite.resetPostPipeline();

      if (variant === 'HALF_COLOR') {
        // Red eye is converted to monochrome luma to eliminate red retinal rivalry
        // Cyan eye remains in full color
        this.leftImageSprite.setPostPipeline(AnaglyphGrayscalePipeline);
      } else if (variant === 'MONOCHROME') {
        // Both eyes converted to monochrome luma
        this.leftImageSprite.setPostPipeline(AnaglyphGrayscalePipeline);
        this.rightImageSprite.setPostPipeline(AnaglyphGrayscalePipeline);
      }
    } else if (isWebGL) {
      this.leftImageSprite.resetPostPipeline();
      this.rightImageSprite.resetPostPipeline();
    }

    if (technology === 'GOOGLE_CARDBOARD') {
      // --- GOOGLE CARDBOARD SIDE-BY-SIDE (SBS) STEREO VIEW ---
      this.leftImageSprite.setPosition(this.width * 0.25, this.height * 0.5);
      this.leftImageSprite.setDisplaySize(this.width * 0.5, this.height);
      this.leftImageSprite.setBlendMode(Phaser.BlendModes.NORMAL);

      this.rightImageSprite.setPosition(this.width * 0.75, this.height * 0.5);
      this.rightImageSprite.setDisplaySize(this.width * 0.5, this.height);
      this.rightImageSprite.setBlendMode(Phaser.BlendModes.NORMAL);

      // Contrast rebalancing for Google Cardboard (RGB full-color eyes)
      const leftTint = amblyopicEye === 'LEFT' ? 0xffffff : (fellowVal << 16) | (fellowVal << 8) | fellowVal;
      const rightTint = amblyopicEye === 'RIGHT' ? 0xffffff : (fellowVal << 16) | (fellowVal << 8) | fellowVal;

      switch (mode) {
        case 'ANAGLYPH': // Normal Gameplay View in Cardboard mode
          this.leftImageSprite.setVisible(true);
          this.leftImageSprite.setTint(leftTint);
          this.rightImageSprite.setVisible(true);
          this.rightImageSprite.setTint(rightTint);
          this.diagnosticContainer.setVisible(false);
          break;

        case 'LEFT_ONLY':
          this.leftImageSprite.setVisible(true);
          this.leftImageSprite.setTint(leftTint);
          this.rightImageSprite.setVisible(false);
          this.diagnosticContainer.setVisible(false);
          break;

        case 'RIGHT_ONLY':
          this.leftImageSprite.setVisible(false);
          this.rightImageSprite.setVisible(true);
          this.rightImageSprite.setTint(rightTint);
          this.diagnosticContainer.setVisible(false);
          break;

        case 'DIAGNOSTIC_SPLIT':
          this.leftImageSprite.setVisible(true);
          this.leftImageSprite.setTint(leftTint);
          this.rightImageSprite.setVisible(true);
          this.rightImageSprite.setTint(rightTint);
          this.diagnosticContainer.setVisible(true);
          break;
      }

      // Draw Center VR Glasses Seam & Nose Alignment Guide Line
      this.cardboardDivider.clear();
      this.cardboardDivider.fillStyle(0x020617, 1);
      this.cardboardDivider.fillRect(this.width / 2 - 3, 0, 6, this.height);

      this.cardboardDivider.lineStyle(2, 0x38bdf8, 0.9);
      this.cardboardDivider.lineBetween(this.width / 2, 0, this.width / 2, this.height);

      // Top & Bottom alignment notches for headset centering
      this.cardboardDivider.fillStyle(0x38bdf8, 1);
      this.cardboardDivider.fillCircle(this.width / 2, 16, 6);
      this.cardboardDivider.fillCircle(this.width / 2, this.height - 16, 6);

      this.cardboardDivider.lineStyle(1.5, 0x38bdf8, 0.6);
      this.cardboardDivider.strokeCircle(this.width / 2, 16, 12);
      this.cardboardDivider.strokeCircle(this.width / 2, this.height - 16, 12);

      this.cardboardDivider.setVisible(true);

    } else {
      // --- ANAGLYPH RED/CYAN OVERLAY VIEW ---
      this.cardboardDivider.setVisible(false);

      this.leftImageSprite.setPosition(this.width / 2, this.height / 2);
      this.leftImageSprite.setDisplaySize(this.width, this.height);

      this.rightImageSprite.setPosition(this.width / 2, this.height / 2);
      this.rightImageSprite.setDisplaySize(this.width, this.height);

      let redTint = 0xff0000;
      let cyanTint = 0x00ffff;

      if (amblyopicEye === 'LEFT') {
        redTint = 0xff0000;
        cyanTint = (fellowVal << 8) | fellowVal;
      } else {
        cyanTint = 0x00ffff;
        redTint = fellowVal << 16;
      }

      switch (mode) {
        case 'ANAGLYPH':
          this.leftImageSprite.setVisible(true);
          this.leftImageSprite.setTint(redTint);
          this.rightImageSprite.setVisible(true);
          this.rightImageSprite.setTint(cyanTint);
          this.rightImageSprite.setBlendMode(Phaser.BlendModes.ADD);
          this.diagnosticContainer.setVisible(false);
          break;

        case 'LEFT_ONLY':
          this.leftImageSprite.setVisible(true);
          this.leftImageSprite.setTint(amblyopicEye === 'LEFT' ? 0xffffff : (fellowVal << 16) | (fellowVal << 8) | fellowVal);
          this.leftImageSprite.setBlendMode(Phaser.BlendModes.NORMAL);
          this.rightImageSprite.setVisible(false);
          this.diagnosticContainer.setVisible(false);
          break;

        case 'RIGHT_ONLY':
          this.leftImageSprite.setVisible(false);
          this.rightImageSprite.setVisible(true);
          this.rightImageSprite.setTint(amblyopicEye === 'RIGHT' ? 0xffffff : (fellowVal << 16) | (fellowVal << 8) | fellowVal);
          this.rightImageSprite.setBlendMode(Phaser.BlendModes.NORMAL);
          this.diagnosticContainer.setVisible(false);
          break;

        case 'DIAGNOSTIC_SPLIT':
          this.leftImageSprite.setVisible(true);
          this.leftImageSprite.setTint(redTint);
          this.rightImageSprite.setVisible(true);
          this.rightImageSprite.setTint(cyanTint);
          this.rightImageSprite.setBlendMode(Phaser.BlendModes.ADD);
          this.diagnosticContainer.setVisible(true);
          break;
      }
    }
  }

  public resize(width: number, height: number): void {
    this.width = width;
    this.height = height;

    this.leftDiagnosticSprite.setPosition(width * 0.25, height * 0.5);
    this.leftDiagnosticSprite.setDisplaySize(width * 0.45, height * 0.45);

    this.rightDiagnosticSprite.setPosition(width * 0.75, height * 0.5);
    this.rightDiagnosticSprite.setDisplaySize(width * 0.45, height * 0.45);

    this.diagnosticText.setPosition(width / 2, height * 0.15);

    this.applyViewMode(this.viewMode);
  }

  public destroy(): void {
    if (this.unsubscribeSettings) {
      this.unsubscribeSettings();
    }
    this.leftImageSprite.destroy();
    this.rightImageSprite.destroy();
    this.cardboardDivider.destroy();
    this.diagnosticContainer.destroy();
  }
}
