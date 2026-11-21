import Phaser from 'phaser';
import audioSystem from '../systems/AudioSystem.js';
import storyManager from '../systems/StoryManager.js';
import { generateCustomRockySpriteSheet } from '../assets/rockySpriteGenerator.js';

/**
 * Player Entity (Rocky)
 * Rocky is the MAIN PLAYABLE CHARACTER controlled by the player throughout the game.
 * - 5'11" athletic build
 * - Indian brown skin
 * - Straight black hair & glasses
 * - Casual animated T-shirt and track pants (default) with alternative formal shirt outfit
 * - Full 4-direction movement, physics collisions, rhythmic footsteps, and dynamic depth sorting
 */
export default class Player extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {string} [outfit='casual'] - 'casual' or 'formal'
   * @param {string} [initialDirection='down'] - 'down' | 'up' | 'left' | 'right'
   * @param {'outdoor'|'indoor'} [footstepSurface='outdoor']
   */
  constructor(scene, x, y, outfit = 'casual', initialDirection = 'down', footstepSurface = 'outdoor') {
    const textureKey = outfit === 'formal' ? 'rocky_formal' : 'rocky';
    super(scene, x, y, textureKey, 0);

    // Register with scene and physics simulation
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Character identity & outfit
    this.characterName = 'Rocky';
    this.outfit = outfit;
    this.animPrefix = outfit === 'formal' ? 'rocky-formal' : 'rocky';

    // Movement configuration
    this.speed = 155;
    this.currentDirection = initialDirection || 'down';
    this.isFrozen = false; // Frozen during dialogue/interaction or scene transition
    this.footstepSurface = footstepSurface;
    this.stepTimer = 180;
    this.stepIntervalMs = 270;

    // Arcade Physics Hitbox setup
    // Feet-only collision box tuned to Rocky's 5'11" athletic proportions
    this.body.setSize(16, 10);
    this.body.setOffset(8, 22);
    this.body.setCollideWorldBounds(true);

    // Initialize character animation sets
    this.initAnimations(scene);

    // Play initial directional idle animation
    this.play(`${this.animPrefix}-idle-${this.currentDirection}`);
    this.setDepth(this.y);

    // Subscribe to StoryManager outfit changes
    if (storyManager && typeof storyManager.subscribe === 'function') {
      this.unsubscribeStory = storyManager.subscribe((type, detail) => {
        if (type === 'outfit' && detail?.customOutfit) {
          this.applyCustomOutfit(detail.customOutfit);
        }
      });
    }
  }

  preDestroy() {
    if (this.unsubscribeStory) {
      this.unsubscribeStory();
      this.unsubscribeStory = null;
    }
    super.preDestroy();
  }

  /**
   * Initializes walking and idle animations for all 4 directions.
   */
  initAnimations(scene) {
    const anims = scene.anims;
    const outfits = [
      { prefix: 'rocky', texture: 'rocky' },
      { prefix: 'rocky-formal', texture: 'rocky_formal' },
    ];

    outfits.forEach(({ prefix, texture }) => {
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
              frames: anims.generateFrameNumbers(texture, { frames }),
              frameRate: 8,
              repeat: -1,
            });
          } else {
            anims.create({
              key,
              frames: [{ key: texture, frame: frames[0] }],
              frameRate: 1,
            });
          }
        }
      });
    });
  }

  /**
   * Updates player movement, animation state, footsteps, and Y-depth sorting.
   * @param {{ x: number, y: number }} movementVector - Normalized direction vector
   * @param {number} [delta=16] - Frame delta in milliseconds
   */
  update(movementVector, delta = 16) {
    // Continuous dynamic depth sorting (Y-sorting)
    this.setDepth(this.y);

    if (this.isFrozen) {
      this.body.setVelocity(0, 0);
      this.play(`${this.animPrefix}-idle-${this.currentDirection}`, true);
      return;
    }

    const { x, y } = movementVector;

    if (x === 0 && y === 0) {
      // Idle state
      this.body.setVelocity(0, 0);
      this.stepTimer = 180;
      this.play(`${this.animPrefix}-idle-${this.currentDirection}`, true);
    } else {
      // Active movement
      this.body.setVelocity(x * this.speed, y * this.speed);

      // Determine facing direction (prioritize horizontal on diagonals)
      if (Math.abs(x) > Math.abs(y)) {
        this.currentDirection = x < 0 ? 'left' : 'right';
      } else {
        this.currentDirection = y < 0 ? 'up' : 'down';
      }

      this.play(`${this.animPrefix}-walk-${this.currentDirection}`, true);

      // Rhythmic footstep audio feedback
      this.stepTimer += Math.min(delta, 50);
      if (this.stepTimer >= this.stepIntervalMs) {
        this.stepTimer = 0;
        audioSystem.playFootstep(this.footstepSurface);
      }
    }
  }

  /**
   * Explicitly sets facing direction and updates idle sprite frame.
   */
  setDirection(direction) {
    if (!direction) return;
    this.currentDirection = direction;
    this.play(`${this.animPrefix}-idle-${this.currentDirection}`, true);
  }

  /**
   * Switches Rocky between casual and formal outfits.
   * @param {'casual'|'formal'} outfit
   */
  setOutfit(outfit) {
    this.outfit = outfit;
    const textureKey = outfit === 'formal' ? 'rocky_formal' : 'rocky';
    this.animPrefix = outfit === 'formal' ? 'rocky-formal' : 'rocky';

    this.setTexture(textureKey);
    if (this.body) {
      this.body.setSize(16, 10);
      this.body.setOffset(8, 22);
    }
    this.initAnimations(this.scene);
    this.play(`${this.animPrefix}-idle-${this.currentDirection}`, true);
  }

  /**
   * Dynamically regenerates Rocky's in-game pixel-art sprite sheet with chosen custom outfit.
   * @param {object} customOutfit - { top, bottom, footwear, preset }
   */
  applyCustomOutfit(customOutfit) {
    if (!customOutfit || !this.scene) return;
    this.customOutfit = customOutfit;
    generateCustomRockySpriteSheet(this.scene, customOutfit, 'rocky');

    const anims = this.scene.anims;
    const animDefs = [
      { key: 'rocky-walk-down', frames: [0, 1, 2, 3] },
      { key: 'rocky-idle-down', frames: [0] },
      { key: 'rocky-walk-left', frames: [4, 5, 6, 7] },
      { key: 'rocky-idle-left', frames: [4] },
      { key: 'rocky-walk-right', frames: [8, 9, 10, 11] },
      { key: 'rocky-idle-right', frames: [8] },
      { key: 'rocky-walk-up', frames: [12, 13, 14, 15] },
      { key: 'rocky-idle-up', frames: [12] },
    ];

    animDefs.forEach(({ key, frames }) => {
      if (anims.exists(key)) anims.remove(key);
      if (frames.length > 1) {
        anims.create({
          key,
          frames: anims.generateFrameNumbers('rocky', { frames }),
          frameRate: 8,
          repeat: -1,
        });
      } else {
        anims.create({
          key,
          frames: [{ key: 'rocky', frame: frames[0] }],
          frameRate: 1,
        });
      }
    });

    this.animPrefix = 'rocky';
    this.setTexture('rocky');
    if (this.body) {
      this.body.setSize(16, 10);
      this.body.setOffset(8, 22);
    }
    this.play(`rocky-idle-${this.currentDirection}`, true);
  }

  /**
   * Freezes player movement during interaction dialogues or transitions.
   */
  setFrozen(state) {
    this.isFrozen = state;
    if (state) {
      this.body.setVelocity(0, 0);
      this.play(`${this.animPrefix}-idle-${this.currentDirection}`, true);
    }
  }
}
