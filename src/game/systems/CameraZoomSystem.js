import Phaser from 'phaser';
import storyManager from './StoryManager.js';

export const MIN_CAMERA_ZOOM = 1.00; // Normal position: fits the screen correctly, no shrinking
export const MAX_CAMERA_ZOOM = 1.80; // Closer intimate view of Rocky and Anya
export const DEFAULT_CAMERA_ZOOM = 1.00;
export const ZOOM_STEP = 0.15;
export const STORAGE_KEY_ZOOM = 'our_little_world_zoom_v1';

/**
 * Reads persisted zoom level from localStorage safely.
 * @returns {number}
 */
export function getStoredZoom() {
  return DEFAULT_CAMERA_ZOOM;
}

/**
 * Saves zoom level to localStorage safely (no-op: always start at normal 1.00x fit).
 * @param {number} zoom
 */
export function setStoredZoom(zoom) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEY_ZOOM);
    }
  } catch {}
}

/**
 * CameraZoomSystem provides smooth, intuitive camera zooming across all devices:
 * - Mouse Scroll Wheel: Scroll UP to zoom in, scroll DOWN to zoom out.
 * - Keyboard Shortcuts: [+] / [=] / [Z] to zoom in, [-] / [_] / [X] to zoom out, [0] / [C] to reset.
 * - Mobile Touch: 2-finger pinch gesture detection.
 * - On-screen HUD buttons: [-] and [+] with a [1.0x] reset badge in HUDSystem.
 * - Inverse-zoom UI alignment: Keeps all on-screen UI containers (HUD, dialogue, mobile controls,
 *   atmosphere tint) pinned rock-solid to their exact screen pixels and scale regardless of camera zoom.
 * - Persistence: Automatically remembers Rocky's camera zoom level across scenes via localStorage.
 */
export default class CameraZoomSystem {
  /**
   * @param {Phaser.Scene} scene
   * @param {Phaser.Cameras.Scene2D.Camera} [camera]
   * @param {Array<Phaser.GameObjects.Container|Phaser.GameObjects.Graphics>} [uiElements=[]]
   * @param {object} [options={}]
   */
  constructor(scene, camera = null, uiElements = [], options = {}) {
    this.scene = scene;
    this.camera = camera || scene.cameras.main;
    this.minZoom = options.minZoom || MIN_CAMERA_ZOOM;
    this.maxZoom = options.maxZoom || MAX_CAMERA_ZOOM;
    this.defaultZoom = options.defaultZoom || DEFAULT_CAMERA_ZOOM;
    this.step = options.step || ZOOM_STEP;

    // Wipe any stale/corrupted zoom level (< 1.00) from previous builds immediately
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = parseFloat(window.localStorage.getItem(STORAGE_KEY_ZOOM));
        if (Number.isNaN(stored) || stored < 1.00 || stored > MAX_CAMERA_ZOOM) {
          window.localStorage.removeItem(STORAGE_KEY_ZOOM);
        }
      }
    } catch {}

    // Normal position every time: start at 1.00x (fits screen 100% perfectly)
    this.currentZoom = this.defaultZoom;
    this.targetZoom = this.defaultZoom;

    // Registered UI containers/graphics that must stay fixed on screen (scale 1.0, fixed screen coords)
    this.uiElements = [];
    if (Array.isArray(uiElements)) {
      this.registerUI(uiElements);
    }

    // Callbacks when zoom changes (e.g. to update HUD badge)
    this.listeners = [];

    // Active touch pointers for 2-finger pinch gestures
    this.activeTouches = new Map();
    this.pinchInitialDistance = null;
    this.pinchInitialZoom = null;
    this.modalCloseGracePeriodUntil = 0;
    this.savedCameraState = null;

    // Bound listeners for clean destruction
    this.handleWheel = this.handleWheel.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleKeyPlus = this.handleKeyPlus.bind(this);
    this.handleKeyMinus = this.handleKeyMinus.bind(this);
    this.handleKeyReset = this.handleKeyReset.bind(this);
    this.handleWindowKeyDown = this.handleWindowKeyDown.bind(this);

    this.bindEvents();

    // Preserve the original game camera state before phone chat or journal opens,
    // and restore it reliably when closed. The background game world behind the modal
    // remains visually unchanged without being shifted, cropped, or forced into an arbitrary reset.
    this.unsubscribeStory = storyManager.subscribe((type, detail) => {
      if (type === 'phone' || type === 'journal') {
        const isOpening = Boolean(detail?.isOpen || detail?.modalOpen);
        if (isOpening) {
          if (!this.savedCameraState) {
            this.savedCameraState = {
              currentZoom: this.currentZoom,
              targetZoom: this.targetZoom,
            };
          }
          if (this.scene?.input) {
            this.scene.input.enabled = false;
          }
        } else {
          if (this.scene?.input) {
            this.scene.input.enabled = true;
            if (this.scene.input.manager?.pointers) {
              this.scene.input.manager.pointers.forEach((p) => {
                if (p && typeof p.reset === 'function') p.reset();
              });
            }
          }
          if (this.savedCameraState) {
            this.targetZoom = this.savedCameraState.targetZoom;
            this.currentZoom = this.savedCameraState.currentZoom;
            this.applyZoom(this.currentZoom);
            this.notifyListeners(this.targetZoom);
            this.savedCameraState = null;
          }
          this.activeTouches.clear();
          this.pinchInitialDistance = null;
          this.pinchInitialZoom = null;
          this.modalCloseGracePeriodUntil = Date.now() + 350;
        }
      }
    });

    // Immediately apply initial zoom and UI transforms
    this.applyZoom(this.currentZoom);
  }

  /**
   * Registers one or multiple UI containers/objects to remain zoom-invariant.
   * @param {Phaser.GameObjects.GameObject|Array<Phaser.GameObjects.GameObject>} elements
   */
  registerUI(elements) {
    const list = Array.isArray(elements) ? elements : [elements];
    for (const el of list) {
      if (el && !this.uiElements.includes(el)) {
        this.uiElements.push(el);
        this.alignSingleUI(el, this.currentZoom);
      }
    }
  }

  /**
   * Subscribes to zoom change events.
   * @param {function(number): void} callback
   * @returns {function(): void} Unsubscribe function
   */
  onZoomChange(callback) {
    if (typeof callback === 'function') {
      this.listeners.push(callback);
      // Immediately invoke with current zoom
      callback(this.currentZoom);
    }
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  notifyListeners(zoom) {
    for (const cb of this.listeners) {
      try {
        cb(zoom);
      } catch (err) {
        console.error('CameraZoomSystem listener error:', err);
      }
    }
  }

  bindEvents() {
    // 1. Mouse Scroll Wheel
    if (this.scene.input) {
      this.scene.input.on('wheel', this.handleWheel);

      // 2. Touch Pinch
      this.scene.input.on('pointerdown', this.handlePointerDown);
      this.scene.input.on('pointermove', this.handlePointerMove);
      this.scene.input.on('pointerup', this.handlePointerUp);
      this.scene.input.on('pointercancel', this.handlePointerUp);
    }

    // 3. Keyboard Shortcuts
    const kb = this.scene.input?.keyboard;
    if (kb) {
      kb.on('keydown-PLUS', this.handleKeyPlus);
      kb.on('keydown-EQUALS', this.handleKeyPlus);
      kb.on('keydown-NUMPAD_ADD', this.handleKeyPlus);
      kb.on('keydown-Z', this.handleKeyPlus);

      kb.on('keydown-MINUS', this.handleKeyMinus);
      kb.on('keydown-UNDERSCORE', this.handleKeyMinus);
      kb.on('keydown-NUMPAD_SUBTRACT', this.handleKeyMinus);
      kb.on('keydown-X', this.handleKeyMinus);

      kb.on('keydown-ZERO', this.handleKeyReset);
      kb.on('keydown-NUMPAD_ZERO', this.handleKeyReset);
      kb.on('keydown-C', this.handleKeyReset);
    }

    // 4. Global window hotkeys (ensures [-]/[X] zoom out and [0]/[C] reset work anywhere)
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.handleWindowKeyDown);
    }
  }

  handleWindowKeyDown(e) {
    if (e.repeat) return;
    if (storyManager.isModalOpen()) return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea') return;

    const key = e.key;
    if (key === '+' || key === '=' || key === 'z' || key === 'Z') {
      if (Date.now() >= this.modalCloseGracePeriodUntil) {
        this.zoomIn();
      }
    } else if (key === '-' || key === '_' || key === 'x' || key === 'X') {
      this.zoomOut();
    } else if (key === '0' || key === 'c' || key === 'C') {
      this.resetZoom();
    }
  }

  handleWheel(pointer, gameObjects, deltaX, deltaY) {
    if (storyManager.isModalOpen()) return;
    if (deltaY < 0) {
      if (Date.now() >= this.modalCloseGracePeriodUntil) {
        this.zoomIn();
      }
    } else if (deltaY > 0) {
      this.zoomOut();
    }
  }

  handlePointerDown(pointer) {
    if (storyManager.isModalOpen() || Date.now() < this.modalCloseGracePeriodUntil) {
      this.activeTouches.clear();
      return;
    }
    if (pointer.isDown && pointer.id !== undefined) {
      this.activeTouches.set(pointer.id, { x: pointer.x, y: pointer.y });
      if (this.activeTouches.size === 2) {
        const [p1, p2] = Array.from(this.activeTouches.values());
        this.pinchInitialDistance = Math.hypot(p1.x - p2.x, p1.y - p2.y);
        this.pinchInitialZoom = this.targetZoom;
      }
    }
  }

  handlePointerMove(pointer) {
    if (storyManager.isModalOpen() || Date.now() < this.modalCloseGracePeriodUntil) {
      this.activeTouches.clear();
      return;
    }
    if (this.activeTouches.has(pointer.id)) {
      this.activeTouches.set(pointer.id, { x: pointer.x, y: pointer.y });
      if (this.activeTouches.size === 2 && this.pinchInitialDistance) {
        const [p1, p2] = Array.from(this.activeTouches.values());
        const currentDist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
        if (this.pinchInitialDistance > 5) {
          const ratio = currentDist / this.pinchInitialDistance;
          const next = Phaser.Math.Clamp(
            this.pinchInitialZoom * ratio,
            this.minZoom,
            this.maxZoom
          );
          this.setZoom(next, false);
        }
      }
    }
  }

  handlePointerUp(pointer) {
    this.activeTouches.delete(pointer.id);
    if (this.activeTouches.size < 2) {
      this.pinchInitialDistance = null;
      this.pinchInitialZoom = null;
    }
  }

  handleKeyPlus() {
    if (storyManager.isModalOpen()) return;
    this.zoomIn();
  }

  handleKeyMinus() {
    this.zoomOut();
  }

  handleKeyReset() {
    this.resetZoom();
  }

  /**
   * Increases zoom by one step. Blocked while modal is open or during cooldown.
   */
  zoomIn() {
    if (storyManager.isModalOpen() || Date.now() < this.modalCloseGracePeriodUntil) return;
    this.setZoom(this.targetZoom + this.step);
  }

  /**
   * Decreases zoom by one step. If at or near normal fit (1.00x), enforces standard view.
   */
  zoomOut() {
    if (storyManager.isModalOpen()) return;
    if (this.targetZoom <= this.minZoom + 0.01) {
      this.resetZoom();
      return;
    }
    this.setZoom(this.targetZoom - this.step);
  }

  /**
   * Resets zoom to default 1.00x normal fit instantly and locks UI coordinates to (0, 0).
   */
  resetZoom() {
    if (storyManager.isModalOpen()) return;
    this.targetZoom = this.defaultZoom;
    this.currentZoom = this.defaultZoom;
    setStoredZoom(this.defaultZoom);
    this.applyZoom(this.defaultZoom);
    this.notifyListeners(this.defaultZoom);
  }

  /**
   * Sets target camera zoom level.
   * @param {number} value
   * @param {boolean} [smooth=true]
   */
  setZoom(value, smooth = true) {
    if (storyManager.isModalOpen()) return;
    const clamped = Phaser.Math.Clamp(
      Math.round(value * 100) / 100,
      this.minZoom,
      this.maxZoom
    );
    this.targetZoom = clamped;
    setStoredZoom(clamped);

    if (!smooth) {
      this.currentZoom = clamped;
      this.applyZoom(this.currentZoom);
    }
    this.notifyListeners(this.targetZoom);
  }

  /**
   * Called in scene update(time, delta) to smoothly interpolate zoom.
   * Defensively enforces normal fit: zoom can NEVER drop below 1.00x.
   * Keeps camera state frozen while modal is active.
   * @param {number} delta
   */
  update(delta = 16.66) {
    if (storyManager.isModalOpen()) return;
    if (this.currentZoom < 1.00 || this.targetZoom < 1.00) {
      this.currentZoom = 1.00;
      this.targetZoom = 1.00;
      this.applyZoom(1.00);
      return;
    }

    if (Math.abs(this.targetZoom - this.currentZoom) > 0.002) {
      const lerpSpeed = Math.min(1, 0.22 * (delta / 16.66));
      this.currentZoom = Phaser.Math.Linear(this.currentZoom, this.targetZoom, lerpSpeed);
      this.applyZoom(this.currentZoom);
    } else if (this.currentZoom !== this.targetZoom) {
      this.currentZoom = this.targetZoom;
      this.applyZoom(this.currentZoom);
    }
  }

  /**
   * Applies the zoom to Phaser camera and aligns all registered UI containers.
   * @param {number} zoom
   */
  applyZoom(zoom) {
    const safeZoom = Math.max(this.minZoom, zoom);
    if (this.camera) {
      this.camera.setZoom(safeZoom);
    }
    this.alignAllUI(safeZoom);
  }

  /**
   * Aligns all registered UI containers using inverse zoom transforms so they remain
   * perfectly 1:1 on the screen viewport and interactive hit areas remain exact.
   * @param {number} zoom
   */
  alignAllUI(zoom) {
    if (!this.camera) return;
    for (let i = this.uiElements.length - 1; i >= 0; i--) {
      const el = this.uiElements[i];
      if (!el || !el.active || el.destroyed) {
        this.uiElements.splice(i, 1);
        continue;
      }
      this.alignSingleUI(el, zoom);
    }
  }

  /**
   * Applies the exact inverse zoom transform to a single UI container/graphics:
   * scale = 1 / zoom
   * x = (cameraWidth / 2) * (1 - 1 / zoom)
   * y = (cameraHeight / 2) * (1 - 1 / zoom)
   * @param {Phaser.GameObjects.GameObject} el
   * @param {number} zoom
   */
  alignSingleUI(el, zoom) {
    if (!el || typeof el.setScale !== 'function' || typeof el.setPosition !== 'function') return;
    // When at or below normal zoom (1.00), lock strictly to standard pixel-perfect (0, 0) and 1.0 scale
    if (Math.abs(zoom - 1.00) < 0.005 || zoom <= 1.00) {
      el.setScale(1.0);
      el.setPosition(0, 0);
      return;
    }
    const inv = 1 / zoom;
    const cx = (this.camera?.width || 640) / 2;
    const cy = (this.camera?.height || 360) / 2;
    el.setScale(inv);
    el.setPosition(cx * (1 - inv), cy * (1 - inv));
  }

  destroy() {
    if (this.scene?.input) {
      this.scene.input.enabled = true;
      this.scene.input.off('wheel', this.handleWheel);
      this.scene.input.off('pointerdown', this.handlePointerDown);
      this.scene.input.off('pointermove', this.handlePointerMove);
      this.scene.input.off('pointerup', this.handlePointerUp);
      this.scene.input.off('pointercancel', this.handlePointerUp);
    }

    const kb = this.scene?.input?.keyboard;
    if (kb) {
      kb.off('keydown-PLUS', this.handleKeyPlus);
      kb.off('keydown-EQUALS', this.handleKeyPlus);
      kb.off('keydown-NUMPAD_ADD', this.handleKeyPlus);
      kb.off('keydown-Z', this.handleKeyPlus);

      kb.off('keydown-MINUS', this.handleKeyMinus);
      kb.off('keydown-UNDERSCORE', this.handleKeyMinus);
      kb.off('keydown-NUMPAD_SUBTRACT', this.handleKeyMinus);
      kb.off('keydown-X', this.handleKeyMinus);

      kb.off('keydown-ZERO', this.handleKeyReset);
      kb.off('keydown-NUMPAD_ZERO', this.handleKeyReset);
      kb.off('keydown-C', this.handleKeyReset);
    }

    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.handleWindowKeyDown);
    }

    if (this.unsubscribeStory) {
      this.unsubscribeStory();
      this.unsubscribeStory = null;
    }

    this.uiElements = [];
    this.listeners = [];
    this.activeTouches.clear();
    this.savedCameraState = null;
  }
}
