/**
 * NPCScheduleSystem.js
 * Reusable gameplay placement & schedule engine for NPCs across campus scenes.
 *
 * Evaluates each NPC's active placement based on:
 *  - Active chapter number
 *  - Story flags and unlocked memories
 *  - In-game time period ('morning' | 'afternoon' | 'evening')
 *
 * Note: Placements are evaluated on scene entry/load so NPCs spawn naturally
 * at their scheduled destination without visibly teleporting in front of Rocky.
 * These are gameplay placements, not historical daily schedules.
 */

const TILE_SIZE = 32;

const DEFAULT_NPC_SCHEDULES = {
  anya: [
    // Chapter 1 — Memory 1 active: Anya is in CUPGS Classroom A
    {
      id: 'anya_ch1_cupgs_classroom',
      locationName: 'CUPGS — Classroom A',
      scene: 'CupgsInteriorScene',
      col: 5.5,
      row: 5.2,
      facing: 'up',
      condition: (story) =>
        story.getChapter().number === 1 && !story.hasMemory('mem_1_first_sight'),
    },
    // Chapter 1 — Memory 2 active: Anya is at BPUT Park
    {
      id: 'anya_ch1_bput_park',
      locationName: 'BPUT Park',
      scene: 'CollegeScene',
      col: 51.2,
      row: 14.0,
      facing: 'down',
      condition: (story) =>
        story.getChapter().number === 1 &&
        story.hasMemory('mem_1_first_sight') &&
        !story.hasMemory('mem_2_bee_notes'),
    },
    // Chapter 1 — Memory 3 active: Anya is at BPUT Canteen
    {
      id: 'anya_ch1_bput_canteen',
      locationName: 'BPUT Canteen',
      scene: 'CanteenInteriorScene',
      col: 7.2,
      row: 7.8,
      facing: 'left',
      condition: (story) =>
        story.getChapter().number === 1 &&
        story.hasMemory('mem_2_bee_notes') &&
        !story.hasMemory('mem_3_dec6_stickers'),
    },
    // Post-Chapter 1 / General Time-Based Campus Placements (CUPGS, BPUT Park, BPUT Canteen)
    {
      id: 'anya_morning_cupgs',
      locationName: 'CUPGS — Classroom A',
      scene: 'CupgsInteriorScene',
      col: 5.5,
      row: 5.2,
      facing: 'down',
      condition: (story) => story.getTimePeriod() === 'morning',
    },
    {
      id: 'anya_afternoon_park',
      locationName: 'BPUT Park',
      scene: 'CollegeScene',
      col: 51.2,
      row: 14.0,
      facing: 'down',
      condition: (story) => story.getTimePeriod() === 'afternoon',
    },
    {
      id: 'anya_evening_canteen',
      locationName: 'BPUT Canteen',
      scene: 'CanteenInteriorScene',
      col: 7.2,
      row: 7.8,
      facing: 'down',
      condition: (story) => story.getTimePeriod() === 'evening',
    },
  ],
};

export class NPCScheduleSystem {
  constructor(initialSchedules = DEFAULT_NPC_SCHEDULES) {
    this.schedules = {};
    Object.entries(initialSchedules).forEach(([npcId, rules]) => {
      this.registerSchedule(npcId, rules);
    });
  }

  /**
   * Registers or replaces a reusable priority-ordered schedule rule list for an NPC.
   */
  registerSchedule(npcId, rules) {
    if (!npcId || !Array.isArray(rules)) return;
    this.schedules[npcId] = [...rules];
  }

  /**
   * Resolves the NPC's active placement across the entire world for the current story state.
   */
  resolvePlacement(npcId, story) {
    const rules = this.schedules[npcId];
    if (!rules || !story) return null;

    for (const rule of rules) {
      let matched = true;
      if (typeof rule.condition === 'function') {
        try {
          matched = Boolean(rule.condition(story));
        } catch {
          matched = false;
        }
      }
      if (matched) {
        return {
          id: rule.id,
          npcId,
          scene: rule.scene,
          locationName: rule.locationName,
          col: rule.col,
          row: rule.row,
          x: rule.col * TILE_SIZE,
          y: rule.row * TILE_SIZE,
          facing: rule.facing || 'down',
        };
      }
    }

    return null;
  }

  /**
   * Returns placement ONLY if the NPC should spawn in the specified scene.
   * Prevents duplicate NPCs across scenes and prevents visible mid-scene teleporting.
   */
  getPlacementForScene(npcId, sceneKey, story) {
    const placement = this.resolvePlacement(npcId, story);
    if (!placement || placement.scene !== sceneKey) {
      return null;
    }
    return placement;
  }

  /**
   * Returns a human-readable gameplay location label for Journal / quest hints.
   */
  getLocationLabel(npcId, story) {
    const placement = this.resolvePlacement(npcId, story);
    return placement ? placement.locationName : 'BPUT Campus';
  }
}

export const npcScheduleSystem = new NPCScheduleSystem();
export default npcScheduleSystem;
