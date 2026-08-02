import Phaser from 'phaser';

export type CompositorViewMode = 'ANAGLYPH' | 'LEFT_ONLY' | 'RIGHT_ONLY' | 'DIAGNOSTIC_SPLIT';

export class AnaglyphCompositor {
  private scene: Phaser.Scene;
  private leftImageSprite: Phaser.GameObjects.Image;
  private rightImageSprite: Phaser.GameObjects.Image;
  
  // Diagnostic split view elements
  private leftDiagnosticSprite: Phaser.GameObjects.Image;
  private rightDiagnosticSprite: Phaser.GameObjects.Image;
  private diagnosticContainer: Phaser.GameObjects.Container;
  private diagnosticText: Phaser.GameObjects.Text;

  private viewMode: CompositorViewMode = 'ANAGLYPH';
  private width: number;
  private height: number;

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

    // Create Left Eye Sprite (Red Channel)
    this.leftImageSprite = scene.add.image(width / 2, height / 2, leftRT.texture);
    this.leftImageSprite.setTint(0xff0000); // Red mask: preserves Red component (R_left)
    this.leftImageSprite.setDepth(100);
    this.leftImageSprite.setScrollFactor(0);

    // Create Right Eye Sprite (Cyan Channel: Green + Blue)
    this.rightImageSprite = scene.add.image(width / 2, height / 2, rightRT.texture);
    this.rightImageSprite.setTint(0x00ffff); // Cyan mask: preserves Green & Blue components (G_right, B_right)
    this.rightImageSprite.setBlendMode(Phaser.BlendModes.ADD); // Additive blend -> R = L.r, G = R.g, B = R.b
    this.rightImageSprite.setDepth(101);
    this.rightImageSprite.setScrollFactor(0);

    // Diagnostic Split View elements
    this.leftDiagnosticSprite = scene.add.image(width * 0.25, height * 0.5, leftRT.texture);
    this.leftDiagnosticSprite.setDisplaySize(width * 0.45, height * 0.45);

    this.rightDiagnosticSprite = scene.add.image(width * 0.75, height * 0.5, rightRT.texture);
    this.rightDiagnosticSprite.setDisplaySize(width * 0.45, height * 0.45);

    this.diagnosticText = scene.add.text(
      width / 2,
      height * 0.15,
      'DEVELOPMENT DIAGNOSTIC MODE\nLeft Eye Source (Red) | Right Eye Source (Cyan)',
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
    switch (mode) {
      case 'ANAGLYPH':
        this.leftImageSprite.setVisible(true);
        this.leftImageSprite.setTint(0xff0000);
        this.rightImageSprite.setVisible(true);
        this.rightImageSprite.setTint(0x00ffff);
        this.rightImageSprite.setBlendMode(Phaser.BlendModes.ADD);
        this.diagnosticContainer.setVisible(false);
        break;

      case 'LEFT_ONLY':
        this.leftImageSprite.setVisible(true);
        this.leftImageSprite.setTint(0xffffff); // Full grayscale/RGB
        this.rightImageSprite.setVisible(false);
        this.diagnosticContainer.setVisible(false);
        break;

      case 'RIGHT_ONLY':
        this.leftImageSprite.setVisible(false);
        this.rightImageSprite.setVisible(true);
        this.rightImageSprite.setTint(0xffffff); // Full grayscale/RGB
        this.rightImageSprite.setBlendMode(Phaser.BlendModes.NORMAL);
        this.diagnosticContainer.setVisible(false);
        break;

      case 'DIAGNOSTIC_SPLIT':
        this.leftImageSprite.setVisible(true);
        this.leftImageSprite.setTint(0xff0000);
        this.rightImageSprite.setVisible(true);
        this.rightImageSprite.setTint(0x00ffff);
        this.rightImageSprite.setBlendMode(Phaser.BlendModes.ADD);

        this.diagnosticContainer.setVisible(true);
        break;
    }
  }

  public resize(width: number, height: number): void {
    this.width = width;
    this.height = height;

    this.leftImageSprite.setPosition(width / 2, height / 2);
    this.rightImageSprite.setPosition(width / 2, height / 2);

    this.leftDiagnosticSprite.setPosition(width * 0.25, height * 0.5);
    this.leftDiagnosticSprite.setDisplaySize(width * 0.45, height * 0.45);

    this.rightDiagnosticSprite.setPosition(width * 0.75, height * 0.5);
    this.rightDiagnosticSprite.setDisplaySize(width * 0.45, height * 0.45);

    this.diagnosticText.setPosition(width / 2, height * 0.15);
  }

  public destroy(): void {
    this.leftImageSprite.destroy();
    this.rightImageSprite.destroy();
    this.diagnosticContainer.destroy();
  }
}
