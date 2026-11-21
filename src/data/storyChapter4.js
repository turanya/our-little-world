/**
 * storyChapter4.js
 * Chapter 4 — First Date at Hanuman Vatika
 *
 * Modular chapter data built strictly from the supplied real-life facts:
 *  - This was Rocky and Anya's first date.
 *  - Location: Hanuman Vatika (Rourkela).
 *  - Context: Hanuman Puja.
 *  - Date: Not specified.
 *  - No particularly funny or memorable incident is recalled.
 *
 * Strict accuracy & respect rules:
 *  - Do NOT fabricate conversations, romantic gestures, exact date, or incidents.
 *  - Environmental exploration prompts are clearly framed as peaceful atmosphere,
 *    never as historical claims.
 *  - Depiction of Hanuman Vatika and Hanuman Puja remains calm and respectful.
 */

import { ensureChapter5Unlocked } from './storyChapter5.js';

export const CHAPTER_4_META = {
  id: 'chapter_4',
  number: 4,
  title: 'Hanuman Vatika',
  description:
    'After officially beginning their relationship on June 5, 2023, Rocky and Anya visit Hanuman Vatika for their first date in the context of Hanuman Puja.',
};

export const CHAPTER_4_MEMORIES = {
  hanumanVatikaDate: {
    id: 'mem_6_hanuman_vatika',
    title: 'Memory 6: First Date at Hanuman Vatika',
    dateLabel: 'Date not specified',
    isDated: false,
    summary:
      'Rocky and Anya\'s first date took place at Hanuman Vatika in the context of Hanuman Puja. It was a quiet, unhurried visit together — with no particular funny or dramatic incident recalled, simply a peaceful first outing as a couple.',
  },
};

export const CHAPTER_4_QUESTS = {
  hanumanVatika: {
    id: 'q_ch4_hanuman_vatika',
    title: 'First Date at Hanuman Vatika',
    description:
      'Travel from BPUT Main Gate (or invite Anya on campus) to visit Hanuman Vatika together for Hanuman Puja, explore the peaceful grounds, and record the memory.',
    step: 'Visit BPUT Main Gate (or speak with Anya) to head to Hanuman Vatika together.',
    objectives: [
      { text: 'Travel to Hanuman Vatika together with Anya', done: false },
      { text: 'Explore the peaceful grounds of Hanuman Vatika (visit 2 quiet spots)', done: false },
      { text: 'Pause at the Garden Bench Pavilion to record Memory 6', done: false },
    ],
  },
};

/**
 * Tracks how many peaceful atmosphere spots Rocky & Anya have visited in Hanuman Vatika.
 */
export const HANUMAN_VATIKA_SPOT_FLAGS = [
  'hv_visited_puja_mandap',
  'hv_visited_shrine_courtyard',
  'hv_visited_marigold_garden',
  'hv_visited_lotus_pond',
];

export function countVisitedHanumanVatikaSpots(story) {
  if (!story) return 0;
  return HANUMAN_VATIKA_SPOT_FLAGS.filter((flag) => story.hasFlag(flag)).length;
}

/**
 * Records a visited Hanuman Vatika spot and updates Quest objective 1 once 2+ spots are visited.
 */
export function markHanumanVatikaSpotVisited(story, flagKey) {
  if (!story || !flagKey) return 0;
  if (!story.hasFlag(flagKey)) {
    story.setFlag(flagKey, true);
  }
  const visited = countVisitedHanumanVatikaSpots(story);
  if (
    visited >= 2 &&
    story.getQuestStatus(CHAPTER_4_QUESTS.hanumanVatika.id) === 'active'
  ) {
    story.updateQuestStep(
      CHAPTER_4_QUESTS.hanumanVatika.id,
      'Pause at the Quiet Garden Pavilion with Anya to record your First Date memory.',
      1
    );
  }
  return visited;
}

/**
 * Unlocks Chapter 4 seamlessly once Chapter 3 (June 5, 2023) is completed.
 * Safe to call repeatedly on existing Milestone 9 saves without resetting progress.
 */
export function ensureChapter4Unlocked(story) {
  if (!story) return false;
  if (!story.hasFlag('chapter_3_completed')) return false;

  const ch = story.getChapter();
  if (ch.number < 4) {
    story.setChapter(CHAPTER_4_META);
  } else if (ch.number === 4 && ch.title !== CHAPTER_4_META.title) {
    story.setChapter(CHAPTER_4_META);
  }

  if (
    !story.hasMemory(CHAPTER_4_MEMORIES.hanumanVatikaDate.id) &&
    story.getQuestStatus(CHAPTER_4_QUESTS.hanumanVatika.id) === 'not_started'
  ) {
    story.startQuest(CHAPTER_4_QUESTS.hanumanVatika);
  }

  return true;
}

/**
 * Grounded, respectful reflection scene at Hanuman Vatika that records Memory 6.
 * Contains zero invented conversations, romantic gestures, exact date, or fictional incidents.
 */
export function buildHanumanVatikaReflectionDialogue(story) {
  return [
    {
      speaker: 'Hanuman Vatika — First Date',
      text: 'The sandstone pathways, marigold garlands, and quiet atmosphere of Hanuman Puja surround the garden grounds of Hanuman Vatika.',
    },
    {
      speaker: 'Hanuman Vatika — First Date',
      text: 'This was Rocky and Anya\'s first date — visiting Hanuman Vatika together in the calm setting of Hanuman Puja.',
    },
    {
      speaker: 'Quiet Reflection',
      text: 'Not every meaningful day has a dramatic twist or funny incident attached to it. Sometimes a first date is simply being there together, walking peacefully side by side.',
      choices: [
        {
          label: 'Take in the calm atmosphere of Hanuman Vatika together.',
          setFlags: { ch4_reflection_note: 'calm_presence' },
          next: [
            {
              speaker: 'Quiet Reflection',
              text: 'Even without an exact date recorded or a single standout incident, the quiet memory of their first outing at Hanuman Vatika stays warm.',
            },
          ],
        },
        {
          label: 'Record this peaceful first date in your Journal.',
          setFlags: { ch4_reflection_note: 'recorded_peacefully' },
          next: [
            {
              speaker: 'Quiet Reflection',
              text: 'You hold on to the simple, genuine feeling of spending your first date together during Hanuman Puja.',
            },
          ],
        },
      ],
    },
    {
      speaker: 'Memory Unlocked',
      text: 'Memory 6: First Date at Hanuman Vatika (Date not specified) recorded in your Journal & Scrapbook!',
      onEnter: (s) => {
        s.unlockMemory(CHAPTER_4_MEMORIES.hanumanVatikaDate);
        s.completeQuest(CHAPTER_4_QUESTS.hanumanVatika.id);
        s.setFlag('chapter_4_completed', true);
        s.setFlag('ch4_stage', 'completed');
        ensureChapter5Unlocked(s);
      },
    },
  ];
}
