import NPC from './NPC.js';

/**
 * Rocky Entity
 * Second character in Our Little World:
 * - 5'11" athletic build
 * - Indian brown skin tone
 * - Straight black hair & glasses
 * - Casual olive T-shirt and track pants outfit
 * - Reusable NPC foundation with facing logic and multi-phase dialogue
 */
export default class Rocky extends NPC {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {string} [outfit='casual'] - 'casual' or 'formal'
   */
  constructor(scene, x, y, outfit = 'casual') {
    const textureKey = outfit === 'formal' ? 'rocky_formal' : 'rocky';
    const animPrefix = outfit === 'formal' ? 'rocky-formal' : 'rocky';

    super(scene, x, y, textureKey, {
      id: 'rocky',
      name: 'Rocky',
      animPrefix: animPrefix,
      interactionRadius: 54,
      facingDirection: 'down',
      dialogues: [
        // Conversation 1: First Encounter in Courtyard
        [
          "Hey Anya! Enjoying the autumn breeze? The courtyard is especially peaceful today.",
          "I was just reviewing my notes by the fountain before afternoon seminar. The sound of water helps me focus.",
          "Let me know if you want to study together later at the library. Catch you in class!"
        ],
        // Conversation 2: Follow-up visit
        [
          "Still taking in the campus sights, Anya? Don't forget, the literature assignment on the chalkboard is due soon!",
          "If you head into Room 101, check the front desk. Someone left fresh autumn poetry there."
        ],
        // Conversation 3: Cozy lingering banter
        [
          "The campus gets really beautiful in the late afternoon when the sun hits the stone pathways.",
          "I'm glad we ran into each other today, Anya. Take care!"
        ]
      ]
    });

    this.outfit = outfit;
  }

  /**
   * Switches Rocky between casual and formal outfits dynamically.
   * @param {'casual'|'formal'} outfit
   */
  setOutfit(outfit) {
    this.outfit = outfit;
    const textureKey = outfit === 'formal' ? 'rocky_formal' : 'rocky';
    this.animPrefix = outfit === 'formal' ? 'rocky-formal' : 'rocky';

    this.setTexture(textureKey);
    this.initAnimations(this.scene, this.animPrefix, textureKey);
    this.play(`${this.animPrefix}-idle-${this.facingDirection}`, true);
  }
}
