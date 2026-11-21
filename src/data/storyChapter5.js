/**
 * storyChapter5.js
 * Chapter 5 — Date at Plutone Mall (Moana 2 & Food Court)
 *
 * Modular chapter data built strictly from the supplied real-life facts:
 *  - Rocky and Anya went on a date at Plutone Mall.
 *  - They watched Moana 2 together at the cinema.
 *  - They ate something tasty at the mall's food court.
 *  - Date: Not specified.
 *
 * Strict accuracy & respect rules:
 *  - Do NOT fabricate conversations, romantic melodrama, exact date, or specific food items.
 *  - The date is explicitly marked as unspecified.
 *  - Exploration of the cinema and food court is grounded in the shared experience.
 */

import { CHAPTER_4_MEMORIES } from './storyChapter4.js';

export const CHAPTER_5_META = {
  id: 'chapter_5',
  number: 5,
  title: 'Plutone Mall',
  description:
    'Rocky and Anya go on a date at Plutone Mall — watching Moana 2 at the cinema and enjoying something tasty together at the food court.',
};

export const CHAPTER_5_MEMORIES = {
  plutoneMallDate: {
    id: 'mem_7_plutone_mall',
    title: 'Memory 7: Date at Plutone Mall',
    dateLabel: 'Date not specified',
    isDated: false,
    summary:
      'Rocky and Anya went on a date at Plutone Mall. Together they watched Moana 2 at the cinema and enjoyed something tasty at the bustling food court.',
  },
};

export const CHAPTER_5_QUESTS = {
  plutoneMall: {
    id: 'q_ch5_plutone_mall',
    title: 'Date at Plutone Mall',
    description:
      'Travel to Plutone Mall together with Anya, watch Moana 2 at the cinema, and enjoy something tasty at the food court.',
    step: 'Visit BPUT Main Gate or talk to Anya to travel to Plutone Mall together.',
    objectives: [
      { text: 'Travel to Plutone Mall together with Anya', done: false },
      { text: 'Head to the Cinema box office & watch Moana 2 with Anya', done: false },
      { text: 'Visit the Food Court to enjoy something tasty together', done: false },
    ],
  },
};

/**
 * Unlocks Chapter 5 seamlessly once Chapter 4 (Hanuman Vatika) is completed.
 * Safe to call repeatedly on existing saves without resetting progress.
 */
export function ensureChapter5Unlocked(story) {
  if (!story) return false;
  const isCh4Done =
    story.hasFlag('chapter_4_completed') ||
    story.hasMemory(CHAPTER_4_MEMORIES.hanumanVatikaDate.id);

  if (!isCh4Done) return false;

  const ch = story.getChapter();
  if (ch.number < 5) {
    story.setChapter(CHAPTER_5_META);
  } else if (ch.number === 5 && ch.title !== CHAPTER_5_META.title) {
    story.setChapter(CHAPTER_5_META);
  }

  if (
    !story.hasMemory(CHAPTER_5_MEMORIES.plutoneMallDate.id) &&
    story.getQuestStatus(CHAPTER_5_QUESTS.plutoneMall.id) === 'not_started'
  ) {
    story.startQuest(CHAPTER_5_QUESTS.plutoneMall);
  }

  return true;
}

/**
 * Interactive dialogue at the Plutone Mall Cinema Box Office / Auditorium 3.
 * Rocky and Anya get their tickets and watch Moana 2 together.
 */
export function buildPlutoneMallCinemaDialogue(story) {
  const isWatched = story?.hasFlag ? story.hasFlag('pm_watched_movie') : false;

  if (isWatched) {
    return [
      {
        speaker: 'Plutone Cinema — Auditorium 3',
        text: 'The marquee lights glow softly above the auditorium doors. You and Anya already enjoyed watching Moana 2 together!',
      },
      {
        speaker: 'Plutone Cinema — Auditorium 3',
        text: 'Head over to the food court to grab something tasty to eat and complete your date experience.',
      },
    ];
  }

  return [
    {
      speaker: 'Plutone Cinema — Box Office',
      text: 'The cinema marquee is brightly lit with posters showing an ocean voyaging adventure across starry night skies and island waves — Moana 2 is now showing.',
    },
    {
      speaker: 'Plutone Cinema — Box Office',
      text: 'You get two tickets for Moana 2 at Auditorium 3. Anya smiles as you both head in through the velvet-lined doors.',
      choices: [
        {
          label: 'Take your seats with Anya and watch Moana 2.',
          next: [
            {
              speaker: 'Watching Moana 2',
              text: 'The auditorium lights dim as the opening ocean melodies echo through the theatre. Watching the animated adventure together brings an easy, comfortable warmth.',
            },
            {
              speaker: 'Movie Complete',
              text: 'The credits roll to upbeat music as the theatre lights softly rise. That was a great movie to watch together!',
              onEnter: (s) => {
                if (s) {
                  s.setFlag('pm_watched_movie', true);
                  if (s.getQuestStatus(CHAPTER_5_QUESTS.plutoneMall.id) === 'active') {
                    s.updateQuestStep(
                      CHAPTER_5_QUESTS.plutoneMall.id,
                      'Head over to the Food Court with Anya to enjoy something tasty together.',
                      1
                    );
                  }
                }
              },
            },
          ],
        },
        {
          label: 'Look at the cinema posters a bit longer first.',
          next: ['You take in the colorful movie posters framing the cinema lobby.'],
        },
      ],
    },
  ];
}

/**
 * Interactive dialogue at the Plutone Mall Food Court Central Dining Table.
 * Rocky and Anya enjoy something tasty together, completing the date and unlocking Memory 7.
 */
export function buildPlutoneMallFoodCourtDialogue(story) {
  const isWatched = story?.hasFlag ? story.hasFlag('pm_watched_movie') : false;
  const hasMem7 = story?.hasMemory
    ? story.hasMemory(CHAPTER_5_MEMORIES.plutoneMallDate.id)
    : false;

  if (hasMem7) {
    return [
      {
        speaker: 'Plutone Mall — Food Court',
        text: 'The food court is filled with pleasant conversation, clinking cutlery, and the aroma of warm dishes.',
      },
      {
        speaker: 'Plutone Mall — Food Court',
        text: 'Sitting here with Anya after watching Moana 2 remains a fond, comfortable date memory.',
      },
    ];
  }

  if (!isWatched) {
    return [
      {
        speaker: 'Plutone Mall — Food Court',
        text: 'The food stalls smell wonderful with tasty treats and refreshments ready at the counters.',
      },
      {
        speaker: 'Food Court Table',
        text: 'Anya suggests: "Let\'s head to the cinema to watch Moana 2 first, then come back here to grab something tasty to eat!"',
      },
    ];
  }

  // Both movie watched and ready to record Memory 7
  return [
    {
      speaker: 'Plutone Mall — Food Court',
      text: 'After the movie, you and Anya find a comfortable table in the vibrant food court and pick out something tasty to eat.',
    },
    {
      speaker: 'Plutone Mall Date',
      text: 'Between the lively chatter of the mall and the warm food on the table, it is a simple, genuine date — watching Moana 2 and sharing good food together.',
      choices: [
        {
          label: 'Enjoy your food and time together with Anya.',
          setFlags: { ch5_date_note: 'enjoyed_together' },
          next: [
            {
              speaker: 'Plutone Mall Date',
              text: 'Without needing an exact calendar date or grand gestures, the real memory of going to Plutone Mall, watching Moana 2, and eating at the food court stays clear and meaningful.',
            },
          ],
        },
        {
          label: 'Record this mall date in your Journal.',
          setFlags: { ch5_date_note: 'recorded_journal' },
          next: [
            {
              speaker: 'Plutone Mall Date',
              text: 'You treasure the relaxed afternoon together — the cinema lights, the animated adventure, and the tasty food court meal.',
            },
          ],
        },
      ],
    },
    {
      speaker: 'Memory Unlocked',
      text: 'Memory 7: Date at Plutone Mall (Date not specified) recorded in your Journal & Scrapbook!',
      onEnter: (s) => {
        if (s) {
          s.unlockMemory(CHAPTER_5_MEMORIES.plutoneMallDate);
          s.completeQuest(CHAPTER_5_QUESTS.plutoneMall.id);
          s.setFlag('chapter_5_completed', true);
          s.setFlag('ch5_stage', 'completed');
        }
      },
    },
  ];
}

/**
 * Pure read-only dialogue queue for Memory 7 Replay in the Journal reader.
 */
export function buildPlutoneMallReflectionDialogue() {
  return [
    {
      speaker: 'Plutone Mall — Date Reflection',
      text: 'Rocky and Anya went on a date at Plutone Mall.',
    },
    {
      speaker: 'Plutone Cinema — Moana 2',
      text: 'Together they headed to the cinema auditorium and watched Moana 2, enjoying the ocean adventure on the big screen.',
    },
    {
      speaker: 'Plutone Food Court',
      text: 'Afterwards, they sat together at the lively food court and ate something tasty to round out the outing.',
    },
    {
      speaker: 'Plutone Mall Date',
      text: 'A grounded, authentic memory of their relationship — peaceful, enjoyable, and shared side by side.',
      choices: [
        {
          label: 'Reflect on this cherished date.',
          next: [
            {
              speaker: 'Plutone Mall Date',
              text: 'The memory of watching Moana 2 and sharing food at Plutone Mall remains a special chapter in their journey.',
            },
          ],
        },
      ],
    },
  ];
}
