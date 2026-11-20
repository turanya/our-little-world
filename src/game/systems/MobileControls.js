import Phaser from 'phaser';
import storyManager from './StoryManager.js';

/**
 * MobileControls renders responsive, pixel-art on-screen touch controls:
 * - 4-way directional D-pad (bottom-left)
 * - Dedicated [E] interaction button (bottom-right)
 *
 * Automatically adapts to touch devices / narrow screens (phones & tablets),
 * activates on first touch event on hybrid devices, stays hidden on desktop
 * laptops (can be toggled with [T]), and disables cleanly while dialogue UI
 * is open so it never interferes with dialogue choices or tapping.
 */
export default class MobileControls {
  /**
   * @param {Phaser.Scene} scene
   * @param {object} [options={}]
   * @param {function} [options.onVisibilityChange]
   */
  constructor(scene, options = {}) {
    this.scene = scene;
    this.onVisibilityChange = options.onVisibilityChange || null;

    // Virtual input state read by InputManager
    this.directions = { up: false, down: false, left: false, right: false };
    this.actionQueued = false;
    this.dialogueBlocked = false;
    this.activePointers = new Map(); // pointerId -> directionKey

    this.isVisible = this.shouldShowByDefault();
    this.container = this.scene.add.container(0, 0).setScrollFactor(0).setDepth(9400);

    this.dpadButtons = {};
    this.actionButton = null;

    this.handleToggleKey = this.handleToggleKey.bind(this);
    this.handleTouchDetect = this.handleTouchDetect.bind(this);
    this.handleResize = this.handleResize.bind(this);
    this.handleGlobalPointerUp = this.handleGlobalPointerUp.bind(this);

    this.buildDpad();
    this.buildActionButton();
    this.applyResponsiveLayout();
    this.setVisible(this.isVisible);
    this.bindEvents();
  }

  /**
   * Detects touch-capable devices or mobile/tablet viewport widths.
   */
  shouldShowByDefault() {
    if (typeof window === 'undefined') return false;
    const hasTouch =
      'ontouchstart' in window ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
      Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const isCompactViewport = window.innerWidth <= 900;
    return hasTouch || isCompactViewport;
  }

  buildDpad() {
    this.dpadContainer = this.scene.add.container(64, 294);
    const btnSize = 28;
    const gap = 2;
    const step = btnSize + gap;

    // Subtle center hub
    const hub = this.scene.add.graphics();
    hub.fillStyle(0x1a162b, 0.72);
    hub.fillRect(-13, -13, 26, 26);
    hub.lineStyle(1, 0x4a4266, 0.85);
    hub.strokeRect(-13, -13, 26, 26);
    this.dpadContainer.add(hub);

    const defs = [
      { key: 'up', x: 0, y: -step, arrow: 'up' },
      { key: 'down', x: 0, y: step, arrow: 'down' },
      { key: 'left', x: -step, y: 0, arrow: 'left' },
      { key: 'right', x: step, y: 0, arrow: 'right' },
    ];

    defs.forEach(({ key, x, y, arrow }) => {
      const btn = this.createPixelDirectionButton(x, y, btnSize, arrow, key);
      this.dpadButtons[key] = btn;
      this.dpadContainer.add(btn.container);
    });

    this.container.add(this.dpadContainer);
  }

  createPixelDirectionButton(x, y, size, arrowDir, dirKey) {
    const container = this.scene.add.container(x, y);
    const half = size / 2;

    const bg = this.scene.add.graphics();
    const drawState = (pressed) => {
      bg.clear();
      // Drop shadow
      bg.fillStyle(0x0c0a14, 0.5);
      bg.fillRoundedRect(-half + 1, -half + 2, size, size, 4);
      // Button body
      bg.fillStyle(pressed ? 0x3b3554 : 0x1d192b, pressed ? 0.92 : 0.78);
      bg.fillRoundedRect(-half, -half, size, size, 4);
      // Pixel border
      bg.lineStyle(1.5, pressed ? 0xf2c14e : 0x625882, 0.95);
      bg.strokeRoundedRect(-half, -half, size, size, 4);

      // Crisp pixel arrow glyph (no emoji)
      bg.fillStyle(pressed ? 0xfce068 : 0xf4ede2, 1);
      if (arrowDir === 'up') {
        bg.fillTriangle(0, -6, -6, 4, 6, 4);
      } else if (arrowDir === 'down') {
        bg.fillTriangle(0, 6, -6, -4, 6, -4);
      } else if (arrowDir === 'left') {
        bg.fillTriangle(-6, 0, 4, -6, 4, 6);
      } else if (arrowDir === 'right') {
        bg.fillTriangle(6, 0, -4, -6, -4, 6);
      }
    };
    drawState(false);

    // Interactive touch hit area (slightly generous for thumbs)
    const hitZone = this.scene.add
      .zone(0, 0, size + 6, size + 6)
      .setInteractive({ useHandCursor: true });

    hitZone.on('pointerdown', (pointer) => {
      if (!this.isVisible || this.dialogueBlocked) return;
      this.activePointers.set(pointer.id, dirKey);
      this.directions[dirKey] = true;
      drawState(true);
    });

    hitZone.on('pointerover', (pointer) => {
      if (!this.isVisible || this.dialogueBlocked || !pointer.isDown) return;
      // Allow smooth thumb sliding across D-pad buttons
      const prevDir = this.activePointers.get(pointer.id);
      if (prevDir && prevDir !== dirKey && this.dpadButtons[prevDir]) {
        this.directions[prevDir] = false;
        this.dpadButtons[prevDir].drawState(false);
      }
      this.activePointers.set(pointer.id, dirKey);
      this.directions[dirKey] = true;
      drawState(true);
    });

    hitZone.on('pointerout', (pointer) => {
      if (this.activePointers.get(pointer.id) === dirKey) {
        this.activePointers.delete(pointer.id);
        this.directions[dirKey] = false;
        drawState(false);
      }
    });

    container.add([bg, hitZone]);
    return { container, bg, hitZone, drawState };
  }

  buildActionButton() {
    this.actionContainer = this.scene.add.container(584, 302);
    const radius = 22;

    const bg = this.scene.add.graphics();
    const drawState = (pressed) => {
      bg.clear();
      // Shadow
      bg.fillStyle(0x0c0a14, 0.5);
      bg.fillCircle(1, 2, radius);
      // Button body
      bg.fillStyle(pressed ? 0x8f5534 : 0x26213d, pressed ? 0.95 : 0.84);
      bg.fillCircle(0, 0, radius);
      // Amber ring border
      bg.lineStyle(2, pressed ? 0xfce068 : 0xe59866, 0.98);
      bg.strokeCircle(0, 0, radius);
    };
    drawState(false);

    const label = this.scene.add
      .text(0, -2, 'E', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '15px',
        color: '#fdf6e2',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const sub = this.scene.add
      .text(0, 10, 'ACT', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '7px',
        color: '#e59866',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const hitZone = this.scene.add
      .zone(0, 0, radius * 2 + 10, radius * 2 + 10)
      .setInteractive({ useHandCursor: true });

    hitZone.on('pointerdown', () => {
      if (!this.isVisible || this.dialogueBlocked) return;
      drawState(true);
      this.actionQueued = true;
    });

    hitZone.on('pointerup', () => drawState(false));
    hitZone.on('pointerout', () => drawState(false));

    this.actionContainer.add([bg, label, sub, hitZone]);
    this.actionButton = { container: this.actionContainer, drawState, hitZone };
    this.container.add(this.actionContainer);
  }

  /**
   * Adapts control placement and scale slightly between phones and larger tablets.
   */
  applyResponsiveLayout() {
    const isTablet = typeof window !== 'undefined' && window.innerWidth > 768 && window.innerWidth <= 1180;
    const scale = isTablet ? 0.92 : 1.0;

    if (this.dpadContainer) {
      this.dpadContainer.setScale(scale);
      this.dpadContainer.setPosition(isTablet ? 58 : 64, isTablet ? 298 : 292);
    }
    if (this.actionContainer) {
      this.actionContainer.setScale(scale);
      this.actionContainer.setPosition(isTablet ? 586 : 582, isTablet ? 302 : 296);
    }
  }

  bindEvents() {
    const input = this.scene.input;
    if (input) {
      input.on('pointerup', this.handleGlobalPointerUp);
      input.on('pointerdown', this.handleTouchDetect);
      if (input.keyboard) {
        input.keyboard.on('keydown-T', this.handleToggleKey);
      }
    }
    if (this.scene.scale) {
      this.scene.scale.on('resize', this.handleResize);
    }
  }

  handleGlobalPointerUp(pointer) {
    const dirKey = this.activePointers.get(pointer.id);
    if (dirKey && this.dpadButtons[dirKey]) {
      this.activePointers.delete(pointer.id);
      this.directions[dirKey] = false;
      this.dpadButtons[dirKey].drawState(false);
    }
  }

  /**
   * Auto-shows touch controls on hybrid touch laptops/tablets the first time a real touch occurs.
   */
  handleTouchDetect(pointer) {
    if (pointer && pointer.wasTouch && !this.isVisible) {
      this.setVisible(true);
    }
  }

  handleToggleKey() {
    if (storyManager.isModalOpen()) return;
    this.setVisible(!this.isVisible);
  }

  handleResize() {
    this.applyResponsiveLayout();
  }

  /**
   * Hides and resets touch controls while dialogue UI is active so touches
   * cleanly advance dialogue or tap choice buttons without interference.
   */
  setDialogueActive(isOpen) {
    if (this.dialogueBlocked === isOpen) return;
    this.dialogueBlocked = isOpen;

    if (isOpen) {
      this.resetInputState();
      this.container.setVisible(false);
    } else {
      this.container.setVisible(this.isVisible);
    }
  }

  setVisible(visible) {
    this.isVisible = Boolean(visible);
    if (!this.isVisible) {
      this.resetInputState();
    }
    this.container.setVisible(this.isVisible && !this.dialogueBlocked);

    if (this.onVisibilityChange) {
      this.onVisibilityChange(this.isVisible);
    }
  }

  resetInputState() {
    this.activePointers.clear();
    this.actionQueued = false;
    Object.keys(this.directions).forEach((k) => {
      this.directions[k] = false;
      if (this.dpadButtons[k]) {
        this.dpadButtons[k].drawState(false);
      }
    });
    if (this.actionButton) {
      this.actionButton.drawState(false);
    }
  }

  /**
   * Returns current virtual D-pad direction vector { x: -1..1, y: -1..1 }.
   */
  getMovementVector() {
    if (!this.isVisible || this.dialogueBlocked) {
      return { x: 0, y: 0 };
    }
    let dx = 0;
    let dy = 0;
    if (this.directions.left) dx -= 1;
    if (this.directions.right) dx += 1;
    if (this.directions.up) dy -= 1;
    if (this.directions.down) dy += 1;
    return { x: dx, y: dy };
  }

  /**
   * Consumes one-shot [E] button press event.
   */
  consumeActionJustDown() {
    if (!this.actionQueued) return false;
    this.actionQueued = false;
    return true;
  }

  destroy() {
    this.resetInputState();
    const input = this.scene?.input;
    if (input) {
      input.off('pointerup', this.handleGlobalPointerUp);
      input.off('pointerdown', this.handleTouchDetect);
      if (input.keyboard) {
        input.keyboard.off('keydown-T', this.handleToggleKey);
      }
    }
    if (this.scene?.scale) {
      this.scene.scale.off('resize', this.handleResize);
    }
    if (this.container) {
      this.container.destroy();
      this.container = null;
    }
  }
}
