/**
 * memoryReplay.js
 * Side-effect-free Memory Replay definitions, pure dialogue stepper,
 * and confirmed vs. undated Relationship Timeline entries.
 * Ensures replaying any unlocked Chapter 1–4 memory NEVER modifies
 * quest progress, flags, time period, save data, or duplicates rewards.
 */

import {
  CHAPTER_1_MEMORIES,
  buildMemory1Dialogue,
  buildMemory2Dialogue,
  buildMemory3Dialogue,
} from './storyChapter1.js';
import { CHAPTER_2_MEMORIES } from './storyChapter2.js';
import { CHAPTER_3_MEMORIES } from './storyChapter3.js';
import {
  CHAPTER_4_MEMORIES,
  buildHanumanVatikaReflectionDialogue,
} from './storyChapter4.js';
import {
  CHAPTER_5_MEMORIES,
  buildPlutoneMallReflectionDialogue,
} from './storyChapter5.js';

export const ALL_STORY_MEMORIES = [
  {
    ...CHAPTER_1_MEMORIES.firstSight,
    chapterNumber: 1,
    replayType: 'dialogue',
    lockHint: 'Explore CUPGS Classroom A to unlock this memory.',
  },
  {
    ...CHAPTER_1_MEMORIES.beeNotes,
    chapterNumber: 1,
    replayType: 'dialogue',
    lockHint: 'Talk to Anya at BPUT Park during Chapter 1 to unlock this memory.',
  },
  {
    ...CHAPTER_1_MEMORIES.dec6Stickers,
    chapterNumber: 1,
    replayType: 'dialogue',
    lockHint: 'Visit BPUT Canteen or Rocky\'s study desk after Memory 2 to unlock this memory.',
  },
  {
    ...CHAPTER_2_MEMORIES.midnightProposal,
    chapterNumber: 2,
    replayType: 'phone',
    lockHint: 'Complete Chapter 1, then check your phone at Rocky\'s desk in Himalaya Hall during Evening.',
  },
  {
    ...CHAPTER_3_MEMORIES.june5Relationship,
    chapterNumber: 3,
    replayType: 'phone_june5',
    lockHint: 'Complete Chapter 2, catch up with Anya on campus, and read her June 5, 2023 message.',
  },
  {
    ...CHAPTER_4_MEMORIES.hanumanVatikaDate,
    chapterNumber: 4,
    replayType: 'dialogue',
    lockHint: 'Complete Chapter 3, then travel from BPUT Main Gate (or invite Anya) to visit Hanuman Vatika together.',
  },
  {
    ...CHAPTER_5_MEMORIES.plutoneMallDate,
    chapterNumber: 5,
    replayType: 'dialogue',
    lockHint: 'Complete Chapter 4, then travel to Plutone Mall with Anya to watch Moana 2 and visit the food court.',
  },
];

/**
 * Relationship Timeline entries for the Journal Scrapbook.
 * Strictly distinguishes confirmed historical dates from undated memories.
 */
export const RELATIONSHIP_TIMELINE_ENTRIES = [
  {
    id: 'tl_dec6_2022',
    memoryId: CHAPTER_1_MEMORIES.dec6Stickers.id,
    dateDisplay: 'December 6, 2022',
    confirmedDate: true,
    title: 'BEE Notes & Stickers',
    note: 'Anya sent the BEE notes PDF; Rocky replied with a Gojo sticker and learned she watches anime.',
  },
  {
    id: 'tl_dec11_2022',
    memoryId: CHAPTER_2_MEMORIES.midnightProposal.id,
    dateDisplay: 'December 11, 2022',
    confirmedDate: true,
    title: 'The Midnight Proposal',
    note: 'At 12:00 AM, Rocky proposed via message; Anya laughed about her account keeping deleted messages visible and kindly said they had only known each other a few days.',
  },
  {
    id: 'tl_june5_2023',
    memoryId: CHAPTER_3_MEMORIES.june5Relationship.id,
    dateDisplay: 'June 5, 2023',
    confirmedDate: true,
    title: 'Official Relationship Beginning',
    note: 'Anya told Rocky she knew she liked him and asked him to get into a relationship — the official start of their relationship.',
  },
  {
    id: 'tl_hanuman_vatika',
    memoryId: CHAPTER_4_MEMORIES.hanumanVatikaDate.id,
    dateDisplay: 'Date not specified',
    confirmedDate: false,
    title: 'Hanuman Vatika — First Date',
    note: 'Rocky and Anya\'s first date at Hanuman Vatika in the context of Hanuman Puja.',
  },
  {
    id: 'tl_plutone_mall',
    memoryId: CHAPTER_5_MEMORIES.plutoneMallDate.id,
    dateDisplay: 'Date not specified',
    confirmedDate: false,
    title: 'Plutone Mall — Moana 2 & Food Court',
    note: 'Rocky and Anya watched Moana 2 together at the cinema and enjoyed something tasty at the food court.',
  },
];

/**
 * Recursively strips all stateful mutation hooks from dialogue entries so
 * replaying a memory is guaranteed 100% side-effect-free.
 */
function sanitizeEntryForReplay(entry) {
  if (typeof entry === 'string') {
    return { speaker: null, text: entry, choices: null };
  }
  if (!entry || typeof entry !== 'object') return null;

  let cleanChoices = null;
  if (Array.isArray(entry.choices) && entry.choices.length > 0) {
    cleanChoices = entry.choices
      .filter((c) => c && typeof c === 'object' && typeof c.label === 'string')
      .map((c) => ({
        label: c.label,
        next: Array.isArray(c.next)
          ? c.next.map(sanitizeEntryForReplay).filter(Boolean)
          : [],
      }));
  }

  return {
    speaker: entry.speaker || null,
    text: String(entry.text || ''),
    choices: cleanChoices && cleanChoices.length > 0 ? cleanChoices : null,
  };
}

/**
 * Builds an immutable, side-effect-free page list for replaying dialogue-based memories.
 * @param {string} memoryId
 * @returns {Array<{speaker: string|null, text: string, choices: Array|null}>}
 */
export function buildReadOnlyReplayPages(memoryId) {
  let raw = null;
  if (memoryId === CHAPTER_1_MEMORIES.firstSight.id) {
    raw = buildMemory1Dialogue(null);
  } else if (memoryId === CHAPTER_1_MEMORIES.beeNotes.id) {
    raw = buildMemory2Dialogue(null);
  } else if (memoryId === CHAPTER_1_MEMORIES.dec6Stickers.id) {
    raw = buildMemory3Dialogue(null);
  } else if (memoryId === CHAPTER_4_MEMORIES.hanumanVatikaDate.id) {
    raw = buildHanumanVatikaReflectionDialogue(null);
  } else if (memoryId === CHAPTER_5_MEMORIES.plutoneMallDate.id) {
    raw = buildPlutoneMallReflectionDialogue();
  } else {
    return [];
  }

  return raw.map(sanitizeEntryForReplay).filter(Boolean);
}

/**
 * Pure helper to advance a read-only replay queue when the player selects a choice.
 */
export function applyReadOnlyReplayChoice(queue, currentIndex, choice) {
  const nextQueue = [...queue];
  const followUps = Array.isArray(choice?.next) ? choice.next : [];
  if (followUps.length > 0) {
    nextQueue.splice(currentIndex + 1, 0, ...followUps);
  }
  return {
    queue: nextQueue,
    nextIndex: currentIndex + 1,
  };
}
