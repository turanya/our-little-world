/**
 * AmbientNPCSpawner.js
 * Spawns lightweight, non-blocking background student NPCs across campus scenes
 * to bring BPUT, CUPGS, BPUT Canteen, and Himalaya Hall Common Room to life.
 *
 * Design guarantees:
 * - Zero invented character names or personal backstories.
 * - Zero blocking Arcade Physics colliders against Rocky (never traps or blocks paths).
 * - Never registered in InteractionSystem NPC lists (never steals [E] priority from Anya).
 * - Recreates the Chapter 1 CUPGS Classroom A seating arrangement:
 *   Anya with 3 friends on the front bench row, and Rocky's 2 friends on the bench behind.
 * - Cleanly destroyed on scene shutdown (zero cross-scene duplicates or leaked timers).
 */

const TILE_SIZE = 32;

const DIR_TO_FRAME = {
  down: 0,
  left: 1,
  right: 2,
  up: 3,
};

/**
 * Pure, data-driven ambient student placements per scene.
 * Exported for automated collision & scene-isolation verification.
 */
export const AMBIENT_STUDENT_PLACEMENTS = {
  CupgsInteriorScene: [
    // Classroom A — Front bench row (Anya sits at col 5.5, row 5.2 with 3 friends)
    {
      id: 'cupgs_classA_front_f1',
      col: 3.5,
      row: 5.95,
      facing: 'up',
      textureKey: 'bg_student_f1',
      group: 'classA_anya_bench',
    },
    {
      id: 'cupgs_classA_front_f2',
      col: 4.5,
      row: 5.95,
      facing: 'up',
      textureKey: 'bg_student_f2',
      group: 'classA_anya_bench',
    },
    {
      id: 'cupgs_classA_front_f3',
      col: 7.5,
      row: 5.95,
      facing: 'up',
      textureKey: 'bg_student_f3',
      group: 'classA_anya_bench',
    },
    // Classroom A — Back bench row (Rocky's 2 friends behind Anya; col 5.5 left open for Rocky)
    {
      id: 'cupgs_classA_back_m1',
      col: 3.5,
      row: 7.95,
      facing: 'up',
      textureKey: 'bg_student_m1',
      group: 'classA_rocky_bench',
    },
    {
      id: 'cupgs_classA_back_m2',
      col: 7.5,
      row: 7.95,
      facing: 'up',
      textureKey: 'bg_student_m2',
      group: 'classA_rocky_bench',
    },
    // Classroom B & West Corridor Bench (away from all doorways)
    {
      id: 'cupgs_classB_student_1',
      col: 21.5,
      row: 5.95,
      facing: 'up',
      textureKey: 'bg_student_m3',
      group: 'classB_ambient',
    },
    {
      id: 'cupgs_corridor_student_1',
      col: 3.6,
      row: 14.0,
      facing: 'up',
      textureKey: 'bg_student_f2',
      group: 'corridor_ambient',
    },
  ],

  CanteenInteriorScene: [
    // East dining table pair with subtle ambient canteen chatter (Anya sits at west table col 7.2)
    {
      id: 'canteen_east_table_1',
      col: 15.6,
      row: 7.95,
      facing: 'right',
      textureKey: 'bg_student_m1',
      group: 'canteen_chatter',
      chatter: ['Chai is hot today.', 'Samosa break?', 'Next lecture soon.'],
    },
    {
      id: 'canteen_east_table_2',
      col: 16.9,
      row: 7.95,
      facing: 'left',
      textureKey: 'bg_student_m2',
      group: 'canteen_chatter',
      chatter: ['Two cups of chai.', 'Good break after lab.'],
    },
    // South-west table student
    {
      id: 'canteen_south_table_1',
      col: 4.9,
      row: 10.95,
      facing: 'up',
      textureKey: 'bg_student_f3',
      group: 'canteen_chatter',
      chatter: ['Going through notes...', 'Lively canteen today.'],
    },
  ],

  CollegeScene: [
    // CUPGS west plaza edge (well clear of spawn col 28 & doorway col 29)
    {
      id: 'campus_cupgs_plaza_1',
      col: 24.4,
      row: 20.4,
      facing: 'right',
      textureKey: 'bg_student_m3',
      group: 'campus_activity',
      chatter: ['Heading to class.', 'Checked the timetable?'],
    },
    {
      id: 'campus_cupgs_plaza_2',
      col: 25.5,
      row: 20.4,
      facing: 'left',
      textureKey: 'bg_student_f1',
      group: 'campus_activity',
    },
    // BPUT Park east lawn (well away from Anya at col 51.2, row 14.0)
    {
      id: 'campus_park_east_1',
      col: 57.4,
      row: 12.2,
      facing: 'right',
      textureKey: 'bg_student_f2',
      group: 'campus_activity',
      chatter: ['Nice breeze here.', 'Peaceful afternoon.'],
    },
    {
      id: 'campus_park_east_2',
      col: 58.6,
      row: 12.2,
      facing: 'left',
      textureKey: 'bg_student_m1',
      group: 'campus_activity',
    },
    // Canteen outdoor courtyard west edge (well clear of doorway col 46.5, row 47.6)
    {
      id: 'campus_canteen_yard_1',
      col: 43.0,
      row: 48.3,
      facing: 'up',
      textureKey: 'bg_student_m2',
      group: 'campus_activity',
      chatter: ['Grabbing a quick snack.'],
    },
  ],

  HimalayaInteriorScene: [
    // Common Room only — Rocky's personal room and hostel corridors remain clear
    {
      id: 'himalaya_common_1',
      col: 17.6,
      row: 5.5,
      facing: 'down',
      textureKey: 'bg_student_m3',
      group: 'hostel_common',
    },
  ],
};

/**
 * Pure helper returning placements for a given scene key (for runtime & tests).
 */
export function getAmbientPlacementsForScene(sceneKey) {
  const list = AMBIENT_STUDENT_PLACEMENTS[sceneKey];
  if (!Array.isArray(list)) return [];
  return list.map((item) => ({
    ...item,
    x: item.col * TILE_SIZE,
    y: item.row * TILE_SIZE,
    blocksPlayer: false,
  }));
}

export default class AmbientNPCSpawner {
  /**
   * @param {Phaser.Scene} scene
   * @param {string} sceneKey
   */
  constructor(scene, sceneKey) {
    this.scene = scene;
    this.sceneKey = sceneKey;
    this.entries = [];
    this.chatterTimer = null;
    this.activeBubble = null;
    this.activeBubbleHideTimer = null;
    this.chatterCursor = 0;

    this.spawnForScene();
  }

  spawnForScene() {
    const placements = getAmbientPlacementsForScene(this.sceneKey);
    if (!this.scene?.add || placements.length === 0) return;

    placements.forEach((p, idx) => {
      const frame = DIR_TO_FRAME[p.facing] ?? 0;
      const sprite = this.scene.add
        .sprite(p.x, p.y, p.textureKey, frame)
        .setDepth(p.y);

      // Gentle subtle idle breathing bob (1px amplitude, staggered per student)
      let tween = null;
      if (this.scene.tweens) {
        tween = this.scene.tweens.add({
          targets: sprite,
          y: p.y - 1,
          duration: 1400 + (idx % 3) * 280,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
          delay: (idx * 220) % 900,
        });
      }

      this.entries.push({
        id: p.id,
        sprite,
        tween,
        chatter: Array.isArray(p.chatter) ? p.chatter : null,
        x: p.x,
        y: p.y,
      });
    });

    // Schedule subtle intermittent ambient chatter bubbles if any students have chatter
    const chatterSpeakers = this.entries.filter((e) => e.chatter && e.chatter.length > 0);
    if (chatterSpeakers.length > 0 && this.scene.time) {
      this.chatterTimer = this.scene.time.addEvent({
        delay: 5200,
        loop: true,
        callback: () => this.showNextChatterBubble(chatterSpeakers),
      });
    }
  }

  showNextChatterBubble(speakers) {
    if (!this.scene?.add || speakers.length === 0) return;
    this.clearActiveBubble();

    const speaker = speakers[this.chatterCursor % speakers.length];
    const line = speaker.chatter[Math.floor(this.chatterCursor / speakers.length) % speaker.chatter.length];
    this.chatterCursor += 1;

    // Performance & clutter guard: only display if speaker is within camera view
    const cam = this.scene.cameras?.main;
    if (cam && cam.worldView) {
      const v = cam.worldView;
      if (speaker.x < v.left || speaker.x > v.right || speaker.y < v.top || speaker.y > v.bottom) {
        return;
      }
    }

    const container = this.scene.add.container(speaker.x, speaker.y - 24).setDepth(8100).setAlpha(0);
    const text = this.scene.add.text(0, 0, line, {
      fontFamily: '"Courier New", Courier, monospace',
      fontSize: '8px',
      color: '#e8e0cf',
      align: 'center',
    }).setOrigin(0.5);

    const w = Math.max(54, text.width + 12);
    const h = 15;
    const bg = this.scene.add.graphics();
    bg.fillStyle(0x1a162b, 0.78);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 4);
    bg.lineStyle(1, 0x564e73, 0.75);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 4);

    container.add([bg, text]);
    this.activeBubble = container;

    if (this.scene.tweens) {
      this.scene.tweens.add({
        targets: container,
        alpha: 0.92,
        y: speaker.y - 28,
        duration: 260,
        ease: 'Sine.easeOut',
      });
    } else {
      container.setAlpha(0.92);
    }

    if (this.scene.time) {
      this.activeBubbleHideTimer = this.scene.time.delayedCall(2500, () => {
        this.clearActiveBubble();
      });
    }
  }

  clearActiveBubble() {
    if (this.activeBubbleHideTimer) {
      this.activeBubbleHideTimer.remove(false);
      this.activeBubbleHideTimer = null;
    }
    if (this.activeBubble) {
      this.activeBubble.destroy();
      this.activeBubble = null;
    }
  }

  getCount() {
    return this.entries.length;
  }

  destroy() {
    if (this.chatterTimer) {
      this.chatterTimer.remove(false);
      this.chatterTimer = null;
    }
    this.clearActiveBubble();

    for (const entry of this.entries) {
      if (entry.tween) {
        entry.tween.stop();
      }
      if (entry.sprite) {
        entry.sprite.destroy();
      }
    }
    this.entries = [];
  }
}
