/**
 * QuestDestinationResolver.js
 *
 * Centralized, extensible destination resolver for the Magical Firefly Navigation System.
 * Inspects the active story quest and objective, determines the real-world destination,
 * and routes Rocky appropriately across scenes (e.g. directing to doorways or the Main Gate
 * when the goal requires traveling between locations).
 */

const SCENE_EXITS = {
  CupgsInteriorScene: { x: 15 * 32, y: 15.5 * 32, name: 'CUPGS Main Exit Door' },
  CanteenInteriorScene: { x: 11 * 32, y: 13.5 * 32, name: 'Canteen Exit Door' },
  HimalayaInteriorScene: { x: 8 * 32, y: 15.5 * 32, name: 'Hostel Main Entrance Door' },
  HanumanVatikaScene: { x: 14 * 32, y: 19.2 * 32, name: 'Hanuman Vatika Main Gate' },
  PlutoneMallScene: { x: 16 * 32, y: 22 * 32, name: 'Plutone Mall Exit Doors' },
};

/**
 * Resolves the world destination for the active quest in the current scene.
 *
 * @param {object} options
 * @param {object} options.quest - The active quest object { id, step, objectives, status }
 * @param {string} options.sceneKey - Key of the current Phaser scene (e.g. 'CollegeScene')
 * @param {object} options.story - StoryManager instance
 * @param {object} [options.player] - Player entity position { x, y }
 * @returns {object|null} Destination { x, y, name, isExit, destinationKey } or null if none
 */
export function resolveQuestDestination({ quest, sceneKey, story, player }) {
  if (!quest || quest.status !== 'active') return null;

  const questId = quest.id;
  const isCollege = sceneKey === 'CollegeScene';
  const isCupgs = sceneKey === 'CupgsInteriorScene';
  const isCanteen = sceneKey === 'CanteenInteriorScene';
  const isHimalaya = sceneKey === 'HimalayaInteriorScene';
  const isHanuman = sceneKey === 'HanumanVatikaScene';
  const isPlutone = sceneKey === 'PlutoneMallScene';

  // -------------------------------------------------------------------------
  // Chapter 1 — First Sight in CSE
  // -------------------------------------------------------------------------
  if (questId === 'q_ch1_first_sight') {
    if (isCollege) {
      return { x: 29.5 * 32, y: 20 * 32, name: 'CUPGS Main Entrance', destinationKey: 'cupgs_entrance' };
    }
    if (isCupgs) {
      return { x: 5.5 * 32, y: 5.2 * 32, name: "Classroom A — Anya's Bench", destinationKey: 'cupgs_classroom_a' };
    }
    // Inside another interior -> exit to campus first
    if (SCENE_EXITS[sceneKey]) {
      return { ...SCENE_EXITS[sceneKey], isExit: true, destinationKey: 'scene_exit' };
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // Chapter 1 — The BEE Notes Excuse
  // -------------------------------------------------------------------------
  if (questId === 'q_ch1_bee_notes') {
    if (isCollege) {
      return { x: 51.2 * 32, y: 14 * 32, name: "BPUT Park — Anya's Bench", destinationKey: 'bput_park_anya' };
    }
    // In any interior -> exit to campus
    if (SCENE_EXITS[sceneKey]) {
      return { ...SCENE_EXITS[sceneKey], isExit: true, destinationKey: 'scene_exit' };
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // Chapter 1 — December 6, 2022 (BEE Notes PDF & Gojo Sticker)
  // -------------------------------------------------------------------------
  if (questId === 'q_ch1_dec6_stickers') {
    if (isCollege) {
      return { x: 46.5 * 32, y: 47 * 32, name: 'BPUT Canteen Entrance', destinationKey: 'canteen_entrance' };
    }
    if (isCanteen) {
      return { x: 5.5 * 32, y: 8 * 32, name: 'Canteen Dining Table', destinationKey: 'canteen_table' };
    }
    if (isHimalaya) {
      return { x: 7.2 * 32, y: 3.6 * 32, name: "Rocky's Study Desk", destinationKey: 'rocky_desk' };
    }
    if (SCENE_EXITS[sceneKey]) {
      return { ...SCENE_EXITS[sceneKey], isExit: true, destinationKey: 'scene_exit' };
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // Chapter 2 — The Midnight Proposal (December 11, 2022 • 12:00 AM)
  // -------------------------------------------------------------------------
  if (questId === 'q_ch2_midnight_proposal') {
    if (isHimalaya) {
      return { x: 3.1 * 32, y: 3.8 * 32, name: "Rocky's Bed (NightLine Chat)", destinationKey: 'rocky_bed' };
    }
    if (isCollege) {
      return { x: 4.5 * 32, y: 34.5 * 32, name: 'Himalaya Hall Entrance', destinationKey: 'himalaya_entrance' };
    }
    if (SCENE_EXITS[sceneKey]) {
      return { ...SCENE_EXITS[sceneKey], isExit: true, destinationKey: 'scene_exit' };
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // Chapter 3 — June 5, 2023 (Proposal Initiated by Anya)
  // -------------------------------------------------------------------------
  if (questId === 'q_ch3_june5_proposal') {
    if (isHimalaya) {
      return { x: 3.1 * 32, y: 3.8 * 32, name: "Rocky's Bed (NightLine Chat)", destinationKey: 'rocky_bed' };
    }
    if (isCollege) {
      return { x: 4.5 * 32, y: 34.5 * 32, name: 'Himalaya Hall Entrance', destinationKey: 'himalaya_entrance' };
    }
    if (SCENE_EXITS[sceneKey]) {
      return { ...SCENE_EXITS[sceneKey], isExit: true, destinationKey: 'scene_exit' };
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // Chapter 4 — First Date at Hanuman Vatika
  // -------------------------------------------------------------------------
  if (questId === 'q_ch4_hanuman_vatika') {
    if (isHanuman) {
      const mandapVisited = story?.hasFlag('hv_visited_mandap');
      const courtyardVisited = story?.hasFlag('hv_visited_courtyard');
      const marigoldVisited = story?.hasFlag('hv_visited_marigold');
      const lotusVisited = story?.hasFlag('hv_visited_lotus');

      const count = [mandapVisited, courtyardVisited, marigoldVisited, lotusVisited].filter(Boolean).length;

      if (count < 2) {
        // Guide to the closest unvisited peaceful atmosphere spot
        const unvisitedSpots = [
          { visited: mandapVisited, x: 5.5 * 32, y: 10.2 * 32, name: 'Puja Pavilion' },
          { visited: courtyardVisited, x: 14 * 32, y: 5.8 * 32, name: 'Shrine Courtyard' },
          { visited: marigoldVisited, x: 9.2 * 32, y: 15.2 * 32, name: 'Marigold Garden Bed' },
          { visited: lotusVisited, x: 21.8 * 32, y: 10.2 * 32, name: 'Lotus Pond' },
        ].filter((s) => !s.visited);

        if (unvisitedSpots.length > 0) {
          if (player) {
            unvisitedSpots.sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y));
          }
          return { ...unvisitedSpots[0], destinationKey: 'hv_quiet_spot' };
        }
      }

      // 2+ spots visited -> guide to Quiet Garden Bench for Memory 6 unlock
      return { x: 22.0 * 32, y: 14.5 * 32, name: 'Quiet Garden Bench (Memory 6)', destinationKey: 'hv_bench' };
    }

    if (isCollege) {
      return { x: 86 * 32, y: 18.5 * 32, name: 'BPUT Main Gate — Travel to Hanuman Vatika', destinationKey: 'main_gate' };
    }

    if (SCENE_EXITS[sceneKey]) {
      return { ...SCENE_EXITS[sceneKey], isExit: true, destinationKey: 'scene_exit' };
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // Chapter 5 — Date at Plutone Mall (Moana 2 & Food Court)
  // -------------------------------------------------------------------------
  if (questId === 'q_ch5_plutone_mall') {
    if (isPlutone) {
      const watchedMovie =
        (story?.hasFlag && (story.hasFlag('pm_watched_movie') || story.hasFlag('ch5_watched_moana2'))) || false;
      if (!watchedMovie) {
        // Objective 1: Head to cinema box office & watch Moana 2
        return { x: 5 * 32, y: 6.5 * 32, name: 'Plutone Cinemas Box Office (Moana 2)', destinationKey: 'plutone_cinema' };
      }
      // Objective 2: Visit Food Court Table
      return { x: 22 * 32, y: 11.5 * 32, name: 'Food Court Table & Counters', destinationKey: 'plutone_food_court' };
    }

    if (isCollege) {
      return { x: 86 * 32, y: 18.5 * 32, name: 'BPUT Main Gate — Travel to Plutone Mall', destinationKey: 'main_gate' };
    }

    if (SCENE_EXITS[sceneKey]) {
      return { ...SCENE_EXITS[sceneKey], isExit: true, destinationKey: 'scene_exit' };
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // Extensible Fallback for Custom or Future Quests
  // -------------------------------------------------------------------------
  if (quest.targetCoords && typeof quest.targetCoords.x === 'number') {
    if (!quest.targetScene || quest.targetScene === sceneKey) {
      return {
        x: quest.targetCoords.x,
        y: quest.targetCoords.y,
        name: quest.targetCoords.name || quest.title,
        destinationKey: 'custom_destination',
      };
    }
    if (SCENE_EXITS[sceneKey]) {
      return { ...SCENE_EXITS[sceneKey], isExit: true, destinationKey: 'scene_exit' };
    }
  }

  return null;
}
