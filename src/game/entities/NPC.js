import Phaser from 'phaser';

/**
 * Base NPC Entity Class
 * Extends Phaser.Physics.Arcade.Sprite to provide reusable functionality
 * for all college characters: 4-direction animations, facing targets during
 * dialogue, proximity indicators, arcade physics collisions, and depth sorting.
 */
export default class NPC extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {string} textureKey
   * @param {object} config
   */
  constructor(scene, x, y, textureKey, config = {}) {
    super(scene, x, y, textureKey, 0);

    // Register with scene and physics simulation
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Identification & Configuration
    this.npcId = config.id || 'npc';
    this.displayName = config.name || 'Student';
    this.animPrefix = config.animPrefix || 'npc';
    this.interactionRadius = config.interactionRadius || 52;
    this.facingDirection = config.facingDirection || 'down';
    this.isTalking = false;
    this.conversationCount = 0;

    // Dialogue sequences
    this.dialogueSets = config.dialogues || [
      ["Hello there! It's a lovely day on campus."]
    ];

    // Physics body calibrated to feet for 2.5D perspective
    // (Rocky is taller, body offset tuned to feet: 16x10 at y:22)
    this.body.setSize(16, 10);
    this.body.setOffset(8, 22);
    this.body.setImmovable(true);
    this.body.setCollideWorldBounds(true);

    // Register 4-direction animations
    this.initAnimations(scene, this.animPrefix, textureKey);

    // Play initial idle animation
    this.play(`${this.animPrefix}-idle-${this.facingDirection}`);
    this.setDepth(this.y);

    // Floating Interaction Indicator above head
    this.indicator = this.createInteractionIndicator(scene);
  }

  /**
   * Registers directional animations for this NPC type if not already cached.
   */
  initAnimations(scene, prefix, textureKey) {
    const anims = scene.anims;

    const animDefs = [
      { key: `${prefix}-walk-down`, frames: [0, 1, 2, 3] },
      { key: `${prefix}-idle-down`, frames: [0] },
      { key: `${prefix}-walk-left`, frames: [4, 5, 6, 7] },
      { key: `${prefix}-idle-left`, frames: [4] },
      { key: `${prefix}-walk-right`, frames: [8, 9, 10, 11] },
      { key: `${prefix}-idle-right`, frames: [8] },
      { key: `${prefix}-walk-up`, frames: [12, 13, 14, 15] },
      { key: `${prefix}-idle-up`, frames: [12] },
    ];

    animDefs.forEach(({ key, frames }) => {
      if (!anims.exists(key)) {
        if (frames.length > 1) {
          anims.create({
            key,
            frames: anims.generateFrameNumbers(textureKey, { frames }),
            frameRate: 8,
            repeat: -1,
          });
        } else {
          anims.create({
            key,
            frames: [{ key: textureKey, frame: frames[0] }],
            frameRate: 1,
          });
        }
      }
    });
  }

  /**
   * Creates a floating interaction prompt badge above the NPC's head.
   */
  createInteractionIndicator(scene) {
    const container = scene.add.container(this.x, this.y - 34);
    container.setDepth(9999).setVisible(false);

    // Speech bubble icon / prompt pill
    const bg = scene.add.graphics();
    bg.fillStyle(0x1a162b, 0.92);
    bg.fillRoundedRect(-42, -12, 84, 22, 6);
    bg.lineStyle(1.5, 0xe59866, 1);
    bg.strokeRoundedRect(-42, -12, 84, 22, 6);

    // Speech bubble tail
    bg.fillStyle(0x1a162b, 0.92);
    bg.fillTriangle(-4, 10, 4, 10, 0, 14);

    const text = scene.add.text(0, -1, `[E] ${this.displayName}`, {
      fontFamily: '"Courier New", Courier, monospace',
      fontSize: '10px',
      color: '#fdf6e2',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5);

    container.add([bg, text]);

    // Floating bobbing tween
    scene.tweens.add({
      targets: container,
      y: '-=3',
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    return container;
  }

  /**
   * Turns the NPC to face a target position (e.g. Player coordinates).
   * @param {number} targetX
   * @param {number} targetY
   */
  faceTarget(targetX, targetY) {
    const dx = targetX - this.x;
    const dy = targetY - this.y;

    if (Math.abs(dx) > Math.abs(dy)) {
      this.facingDirection = dx > 0 ? 'right' : 'left';
    } else {
      this.facingDirection = dy > 0 ? 'down' : 'up';
    }

    this.play(`${this.animPrefix}-idle-${this.facingDirection}`, true);
  }

  /**
   * Toggles talking state and stops/resumes movement.
   */
  setTalking(isTalking) {
    this.isTalking = isTalking;
    if (isTalking) {
      this.body.setVelocity(0, 0);
      this.play(`${this.animPrefix}-idle-${this.facingDirection}`, true);
    }
  }

  /**
   * Returns dialogue lines for current interaction, advancing conversation state.
   */
  getCurrentDialogue() {
    const setIndex = Math.min(this.conversationCount, this.dialogueSets.length - 1);
    const dialogue = this.dialogueSets[setIndex];
    this.conversationCount++;
    return dialogue;
  }

  /**
   * Updates per-frame positioning, Y-depth sorting, and floating indicator.
   */
  update() {
    // Dynamic depth sorting (Y-sorting)
    this.setDepth(this.y);

    // Keep indicator aligned with NPC position
    if (this.indicator) {
      this.indicator.x = this.x;
      this.indicator.y = this.y - 34;
    }
  }

  destroy(fromScene) {
    if (this.indicator) {
      this.indicator.destroy();
      this.indicator = null;
    }
    super.destroy(fromScene);
  }
}
