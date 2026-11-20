import storyManager from './StoryManager.js';
import audioSystem from './AudioSystem.js';

/**
 * Pure time-of-day atmosphere preset lookup (directly unit-testable).
 * @param {'morning'|'afternoon'|'evening'} period
 * @param {'outdoor'|'indoor'} mode
 */
export function getAtmospherePreset(period = 'morning', mode = 'outdoor') {
  const normalized = period === 'afternoon' || period === 'evening' ? period : 'morning';

  if (normalized === 'morning') {
    return {
      period: 'morning',
      washColor: mode === 'outdoor' ? 0xfff6d6 : 0xfff8e0,
      washAlpha: mode === 'outdoor' ? 0.045 : 0.03,
      sunGlow: mode === 'outdoor' ? { x: 70, y: 24, color: 0xfff9db, innerAlpha: 0.06, outerAlpha: 0.035 } : null,
      horizonAmberAlpha: 0,
      sunbeamColor: 0xfff2bf,
      sunbeamAlpha: 0.09,
      lampsLit: false,
    };
  }

  if (normalized === 'evening') {
    return {
      period: 'evening',
      washColor: mode === 'outdoor' ? 0x1b1538 : 0x1e1836,
      washAlpha: mode === 'outdoor' ? 0.30 : 0.18,
      sunGlow: null,
      horizonAmberAlpha: mode === 'outdoor' ? 0.085 : 0,
      sunbeamColor: 0xd98a4e,
      sunbeamAlpha: 0.045,
      lampsLit: mode === 'outdoor',
    };
  }

  // Afternoon (golden sunlight)
  return {
    period: 'afternoon',
    washColor: mode === 'outdoor' ? 0xffbe6b : 0xffd79e,
    washAlpha: mode === 'outdoor' ? 0.068 : 0.045,
    sunGlow: mode === 'outdoor' ? { x: 610, y: 20, color: 0xffe09e, innerAlpha: 0.06, outerAlpha: 0.04 } : null,
    horizonAmberAlpha: 0,
    sunbeamColor: 0xffe8a3,
    sunbeamAlpha: 0.10,
    lampsLit: false,
  };
}

/**
 * AtmosphereSystem dynamically syncs lighting, indoor window rays, evening
 * lamp-post glows, and BPUT Park drifting leaves with StoryManager.getTimePeriod().
 * Reuses single Graphics instances per layer so time changes never duplicate effects.
 */
export default class AtmosphereSystem {
  /**
   * @param {Phaser.Scene} scene
   * @param {object} [options]
   * @param {'outdoor'|'indoor'} [options.mode='outdoor']
   * @param {object|null} [options.leafBounds=null]
   * @param {Array} [options.sunbeams=[]]
   * @param {Array} [options.lampPositions=[]] - Array of { x, y } campus lantern centers
   * @param {object} [options.story] - StoryManager instance
   */
  constructor(scene, options = {}) {
    this.scene = scene;
    this.mode = options.mode || 'outdoor';
    this.leafBounds = options.leafBounds || null;
    this.sunbeams = options.sunbeams || [];
    this.lampPositions = options.lampPositions || [];
    this.story = options.story || storyManager;
    this.audio = options.audio !== undefined ? options.audio : audioSystem;

    this.leaves = [];
    this.currentPeriod = null;

    // Single reusable Graphics objects (cleared & redrawn on time change — zero duplication)
    this.overlayGraphics = this.scene.add.graphics().setScrollFactor(0).setDepth(8500);
    this.sunbeamGraphics = this.sunbeams.length > 0
      ? this.scene.add.graphics().setDepth(15)
      : null;
    this.lampGlowGraphics = this.lampPositions.length > 0
      ? this.scene.add.graphics().setDepth(8300)
      : null;

    // Apply initial lighting based on current StoryManager time period
    this.applyTimePeriod(this.story.getTimePeriod());

    if (this.leafBounds) {
      this.createDriftingLeaves();
    }

    // Automatically re-sync lighting whenever time changes (e.g. resting or story events)
    this.unsubscribeStory = this.story.subscribe((type) => {
      if (type === 'time' || type === 'reset') {
        this.applyTimePeriod(this.story.getTimePeriod());
      }
    });
  }

  /**
   * Redraws viewport lighting wash, window sunbeams, and evening lamp glows cleanly.
   */
  applyTimePeriod(period) {
    const preset = getAtmospherePreset(period, this.mode);
    this.currentPeriod = preset.period;

    // 1. Viewport lighting overlay
    if (this.overlayGraphics) {
      this.overlayGraphics.clear();
      this.overlayGraphics.fillStyle(preset.washColor, preset.washAlpha);
      this.overlayGraphics.fillRect(0, 0, 640, 360);

      if (preset.sunGlow) {
        const g = preset.sunGlow;
        this.overlayGraphics.fillStyle(g.color, g.innerAlpha);
        this.overlayGraphics.fillCircle(g.x, g.y, 170);
        this.overlayGraphics.fillStyle(g.color, g.outerAlpha);
        this.overlayGraphics.fillCircle(g.x, g.y, 260);
      }

      if (preset.horizonAmberAlpha > 0) {
        // Subtle warm amber dusk band across upper horizon
        this.overlayGraphics.fillStyle(0xd97336, preset.horizonAmberAlpha);
        this.overlayGraphics.fillRect(0, 0, 640, 120);
      }
    }

    // 2. Indoor window sunbeams
    if (this.sunbeamGraphics) {
      this.sunbeamGraphics.clear();
      this.sunbeamGraphics.fillStyle(preset.sunbeamColor, preset.sunbeamAlpha);
      this.sunbeams.forEach(({ x, y, width, height }) => {
        this.sunbeamGraphics.beginPath();
        this.sunbeamGraphics.moveTo(x, y);
        this.sunbeamGraphics.lineTo(x + width, y);
        this.sunbeamGraphics.lineTo(x + width + 18, y + height);
        this.sunbeamGraphics.lineTo(x + 18, y + height);
        this.sunbeamGraphics.closePath();
        this.sunbeamGraphics.fillPath();
      });
    }

    // 3. Softly glowing campus lamp posts during evening dusk
    if (this.lampGlowGraphics) {
      this.lampGlowGraphics.clear();
      if (preset.lampsLit) {
        this.lampPositions.forEach(({ x, y }) => {
          // Layered concentric soft warm amber halos (1 Graphics draw call total)
          this.lampGlowGraphics.fillStyle(0xffb84d, 0.07);
          this.lampGlowGraphics.fillCircle(x, y, 48);
          this.lampGlowGraphics.fillStyle(0xffcf66, 0.12);
          this.lampGlowGraphics.fillCircle(x, y, 28);
          this.lampGlowGraphics.fillStyle(0xffe89e, 0.22);
          this.lampGlowGraphics.fillCircle(x, y, 12);
        });
        this.lampGlowGraphics.setVisible(true);
      } else {
        this.lampGlowGraphics.setVisible(false);
      }
    }

    // 4. Sync subtle procedural time-of-day soundscape (muted-aware)
    if (this.audio && typeof this.audio.startAmbience === 'function') {
      this.audio.startAmbience(preset.period, { mode: this.mode });
    }
  }

  /**
   * Initializes a fixed lightweight pool of drifting leaves in BPUT Park.
   */
  createDriftingLeaves() {
    const b = this.leafBounds;
    const leafCount = 16;
    const tints = [0xd98a36, 0xc76d2c, 0x82b342, 0xe8b948];

    for (let i = 0; i < leafCount; i++) {
      const lx = b.x + Math.random() * b.width;
      const ly = b.y + Math.random() * b.height;
      const sprite = this.scene.add
        .image(lx, ly, 'fx_leaf')
        .setDepth(8200)
        .setAlpha(0.75 + Math.random() * 0.2);

      sprite.setTint(tints[i % tints.length]);
      sprite.setScale(0.85 + Math.random() * 0.35);

      this.leaves.push({
        sprite,
        vx: -10 - Math.random() * 12,
        vy: 8 + Math.random() * 10,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 1.5 + Math.random() * 1.5,
        swayAmp: 12 + Math.random() * 10,
        rotSpeed: (Math.random() - 0.5) * 1.8,
      });
    }
  }

  update(time, delta) {
    // Gentle warm pulse on evening lamp post halos
    if (this.lampGlowGraphics && this.lampGlowGraphics.visible) {
      this.lampGlowGraphics.setAlpha(0.88 + Math.sin(time * 0.0028) * 0.09);
    }

    if (!this.leafBounds || this.leaves.length === 0) return;

    const cam = this.scene.cameras?.main;
    const b = this.leafBounds;

    // Performance guard: skip leaf updates when camera is far from BPUT Park
    if (cam) {
      const view = cam.worldView;
      const margin = 120;
      const visible =
        view.right + margin >= b.x &&
        view.left - margin <= b.x + b.width &&
        view.bottom + margin >= b.y &&
        view.top - margin <= b.y + b.height;
      if (!visible) return;
    }

    const dt = Math.min(delta, 50) / 1000;

    for (let i = 0; i < this.leaves.length; i++) {
      const leaf = this.leaves[i];
      leaf.swayPhase += leaf.swaySpeed * dt;

      leaf.sprite.x += (leaf.vx + Math.sin(leaf.swayPhase) * leaf.swayAmp) * dt;
      leaf.sprite.y += leaf.vy * dt;
      leaf.sprite.rotation += leaf.rotSpeed * dt;

      if (leaf.sprite.x < b.x) {
        leaf.sprite.x = b.x + b.width;
      }
      if (leaf.sprite.y > b.y + b.height) {
        leaf.sprite.y = b.y;
        leaf.sprite.x = b.x + Math.random() * b.width;
      }
    }
  }

  destroy() {
    if (this.audio && typeof this.audio.stopAmbience === 'function') {
      this.audio.stopAmbience();
    }
    if (this.unsubscribeStory) {
      this.unsubscribeStory();
      this.unsubscribeStory = null;
    }
    if (this.overlayGraphics) {
      this.overlayGraphics.destroy();
      this.overlayGraphics = null;
    }
    if (this.sunbeamGraphics) {
      this.sunbeamGraphics.destroy();
      this.sunbeamGraphics = null;
    }
    if (this.lampGlowGraphics) {
      this.lampGlowGraphics.destroy();
      this.lampGlowGraphics = null;
    }
    for (const leaf of this.leaves) {
      if (leaf.sprite) {
        leaf.sprite.destroy();
      }
    }
    this.leaves = [];
  }
}
