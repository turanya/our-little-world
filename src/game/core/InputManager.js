import Phaser from 'phaser';

/**
 * InputManager unifies keyboard controls (WASD, Arrows, E, Space, Enter, Esc)
 * with MobileControls (on-screen D-pad and [E] action button) and fallback
 * swipe-drag input.
 */
export class InputManager {
  constructor(scene, mobileControls = null) {
    this.scene = scene;
    this.mobileControls = mobileControls;
    this.keys = null;
    this.activePointer = null;
    this.isTouchActive = false;
    this.touchStartPos = { x: 0, y: 0 };
    this.touchCurrentPos = { x: 0, y: 0 };

    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
  }

  setMobileControls(mobileControls) {
    this.mobileControls = mobileControls;
  }

  init() {
    const input = this.scene.input;
    if (!input) return;

    if (input.keyboard) {
      this.keys = input.keyboard.addKeys({
        up: Phaser.Input.Keyboard.KeyCodes.UP,
        down: Phaser.Input.Keyboard.KeyCodes.DOWN,
        left: Phaser.Input.Keyboard.KeyCodes.LEFT,
        right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
        w: Phaser.Input.Keyboard.KeyCodes.W,
        s: Phaser.Input.Keyboard.KeyCodes.S,
        a: Phaser.Input.Keyboard.KeyCodes.A,
        d: Phaser.Input.Keyboard.KeyCodes.D,
        space: Phaser.Input.Keyboard.KeyCodes.SPACE,
        enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
        escape: Phaser.Input.Keyboard.KeyCodes.ESC,
        e: Phaser.Input.Keyboard.KeyCodes.E,
      });
    }

    input.on('pointerdown', this.onPointerDown);
    input.on('pointermove', this.onPointerMove);
    input.on('pointerup', this.onPointerUp);
    input.on('pointerupoutside', this.onPointerUp);
  }

  onPointerDown(pointer) {
    // Skip raw drag tracking when on-screen MobileControls D-pad is visible
    if (this.mobileControls && this.mobileControls.isVisible) return;
    this.activePointer = pointer;
    this.isTouchActive = true;
    this.touchStartPos.x = pointer.x;
    this.touchStartPos.y = pointer.y;
    this.touchCurrentPos.x = pointer.x;
    this.touchCurrentPos.y = pointer.y;
  }

  onPointerMove(pointer) {
    if (this.isTouchActive && this.activePointer && this.activePointer.id === pointer.id) {
      this.touchCurrentPos.x = pointer.x;
      this.touchCurrentPos.y = pointer.y;
    }
  }

  onPointerUp(pointer) {
    if (this.activePointer && this.activePointer.id === pointer.id) {
      this.isTouchActive = false;
      this.activePointer = null;
    }
  }

  /**
   * Returns normalized 2D movement vector { x: -1..1, y: -1..1 }
   * Combines keyboard controls and MobileControls D-pad cleanly.
   */
  getMovementVector() {
    let dx = 0;
    let dy = 0;

    // 1. Keyboard controls (always active on laptops/desktops)
    if (this.keys) {
      if (this.keys.left.isDown || this.keys.a.isDown) dx -= 1;
      if (this.keys.right.isDown || this.keys.d.isDown) dx += 1;
      if (this.keys.up.isDown || this.keys.w.isDown) dy -= 1;
      if (this.keys.down.isDown || this.keys.s.isDown) dy += 1;
    }

    // 2. Virtual Mobile D-Pad
    if (this.mobileControls) {
      const mVec = this.mobileControls.getMovementVector();
      if (mVec.x !== 0) dx = mVec.x;
      if (mVec.y !== 0) dy = mVec.y;
    } else if (this.isTouchActive) {
      // Fallback drag-swipe when MobileControls is not attached
      const touchDx = this.touchCurrentPos.x - this.touchStartPos.x;
      const touchDy = this.touchCurrentPos.y - this.touchStartPos.y;
      const deadzone = 14;
      if (Math.abs(touchDx) > deadzone) dx = Math.sign(touchDx);
      if (Math.abs(touchDy) > deadzone) dy = Math.sign(touchDy);
    }

    // Clamp & normalize diagonal vector
    dx = Math.max(-1, Math.min(1, dx));
    dy = Math.max(-1, Math.min(1, dy));

    if (dx !== 0 && dy !== 0) {
      const invLen = 1 / Math.SQRT2;
      return { x: dx * invLen, y: dy * invLen };
    }

    return { x: dx, y: dy };
  }

  /**
   * Action trigger state (Keyboard E / Space / Enter OR MobileControls [E] button)
   */
  isActionJustDown() {
    const mobilePressed = this.mobileControls ? this.mobileControls.consumeActionJustDown() : false;
    if (mobilePressed) return true;

    if (!this.keys) return false;
    return (
      Phaser.Input.Keyboard.JustDown(this.keys.space) ||
      Phaser.Input.Keyboard.JustDown(this.keys.enter) ||
      Phaser.Input.Keyboard.JustDown(this.keys.e)
    );
  }

  /**
   * Returns -1 (up/W), +1 (down/S), or 0 for navigating dialogue choices via keyboard.
   */
  getMenuNavJustDown() {
    if (!this.keys) return 0;
    if (Phaser.Input.Keyboard.JustDown(this.keys.up) || Phaser.Input.Keyboard.JustDown(this.keys.w)) {
      return -1;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.down) || Phaser.Input.Keyboard.JustDown(this.keys.s)) {
      return 1;
    }
    return 0;
  }

  isCancelJustDown() {
    if (!this.keys) return false;
    return Phaser.Input.Keyboard.JustDown(this.keys.escape);
  }

  update() {}

  destroy() {
    const input = this.scene?.input;
    if (input) {
      input.off('pointerdown', this.onPointerDown);
      input.off('pointermove', this.onPointerMove);
      input.off('pointerup', this.onPointerUp);
      input.off('pointerupoutside', this.onPointerUp);
    }
    this.keys = null;
    this.activePointer = null;
    this.mobileControls = null;
  }
}
