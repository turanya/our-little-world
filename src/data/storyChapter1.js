/**
 * storyChapter1.js
 * Chapter 1 — First Encounters
 *
 * Modular, event-driven chapter data built strictly from the supplied memories:
 *  - Memory 1: First Sight (ECE to CSE branch upgrade, classroom bench seating)
 *  - Memory 2: The BEE Notes Excuse (asking for Basic Electrical Engineering notes to get her number)
 *  - Memory 3: December 6, 2022 (PDF notes, Gojo sticker, anime sticker, anime confirmation)
 */

import { ensureChapter2Unlocked } from './storyChapter2.js';

export const CHAPTER_1_META = {
  id: 'chapter_1',
  number: 1,
  title: 'First Encounters',
  description:
    'After upgrading from ECE to CSE at CUPGS, Rocky begins noticing Anya in class and looks for a reason to talk to her.',
};

export const CHAPTER_1_MEMORIES = {
  firstSight: {
    id: 'mem_1_first_sight',
    title: 'Memory 1: First Sight',
    dateLabel: 'After ECE to CSE Upgrade',
    summary:
      'Both Rocky and Anya were upgraded from ECE to CSE. Sitting with two friends behind the bench where Anya sat with three of her friends, Rocky noticed her and thought she looked cool.',
  },
  beeNotes: {
    id: 'mem_2_bee_notes',
    title: 'Memory 2: The BEE Notes Excuse',
    dateLabel: 'CUPGS / BPUT Campus',
    summary:
      'Wanting to get Anya\'s phone number, Rocky asked her for Basic Electrical Engineering (BEE) notes as an excuse.',
  },
  dec6Stickers: {
    id: 'mem_3_dec6_stickers',
    title: 'Memory 3: December 6, 2022',
    dateLabel: 'December 6, 2022',
    summary:
      'Anya sent over the BEE notes PDF. Rocky replied with a Gojo sticker and she sent another anime sticker back. Pretending not to know despite having seen her watching anime in class, Rocky asked — and she confirmed she watched anime.',
  },
};

export const CHAPTER_1_QUESTS = {
  firstSight: {
    id: 'q_ch1_first_sight',
    title: 'First Sight in CSE',
    description: 'Head inside CUPGS and step into Classroom A after the branch upgrade from ECE to CSE.',
    step: 'Enter CUPGS and walk into Classroom A.',
    objectives: [
      { text: 'Enter CUPGS from the campus plaza', done: false },
      { text: 'Notice Anya at the bench ahead in Classroom A', done: false },
    ],
  },
  beeNotes: {
    id: 'q_ch1_bee_notes',
    title: 'The BEE Notes Excuse',
    description: 'Rocky wants to get Anya\'s number. Find her at BPUT Park and ask for Basic Electrical Engineering notes.',
    step: 'Walk east along the main campus road to BPUT Park and talk to Anya.',
    objectives: [
      { text: 'Walk from CUPGS to BPUT Park', done: false },
      { text: 'Ask Anya for Basic Electrical Engineering notes', done: false },
    ],
  },
  dec6Stickers: {
    id: 'q_ch1_dec6_stickers',
    title: 'December 6, 2022',
    description: 'Wait for the BEE notes PDF from Anya. Visit BPUT Canteen or check your study desk in Himalaya Hall.',
    step: 'Check in at BPUT Canteen (or Rocky\'s desk in Himalaya Hall) when the PDF arrives.',
    objectives: [
      { text: 'Receive the BEE notes PDF from Anya', done: false },
      { text: 'Reply with a Gojo sticker and find out about anime', done: false },
    ],
  },
};

/**
 * Ensures Chapter 1 metadata and initial quest are initialized cleanly on fresh saves.
 */
export function ensureChapter1Initialized(story) {
  if (!story) return;

  const ch = story.getChapter();
  if (ch.number === 1 && ch.title !== CHAPTER_1_META.title) {
    story.setChapter(CHAPTER_1_META);
  }

  if (
    !story.hasMemory(CHAPTER_1_MEMORIES.firstSight.id) &&
    story.getQuestStatus(CHAPTER_1_QUESTS.firstSight.id) === 'not_started'
  ) {
    story.startQuest(CHAPTER_1_QUESTS.firstSight);
  }
}

/**
 * Memory 1 Dialogue: Inside CUPGS Classroom A (Anya & three friends at the bench ahead;
 * Rocky & two friends on the bench behind).
 */
export function buildMemory1Dialogue(story) {
  return [
    {
      speaker: 'CUPGS — Classroom A',
      text: 'Classes in the new CSE section are underway after both of you were upgraded from ECE to CSE.',
    },
    {
      speaker: 'CUPGS — Classroom A',
      text: 'Right on the bench ahead, Anya sits with three of her friends. You sit on the bench behind her with two of your friends.',
    },
    {
      speaker: 'Rocky (Thought)',
      text: 'You catch yourself noticing her between the lecture notes. How does she strike you?',
      choices: [
        {
          label: 'She looks genuinely cool.',
          setFlags: { ch1_first_impression: 'cool' },
          next: [
            {
              speaker: 'Rocky (Thought)',
              text: 'There is something effortlessly cool about her. You decide you should find a reason to actually talk to her soon.',
            },
          ],
        },
        {
          label: 'Try to focus on the lecture, even if it is hard not to notice.',
          setFlags: { ch1_first_impression: 'quietly_impressed' },
          next: [
            {
              speaker: 'Rocky (Thought)',
              text: 'Even while taking notes with your two friends, you keep thinking she looks really cool.',
            },
          ],
        },
      ],
    },
    {
      speaker: 'Memory Unlocked',
      text: 'Memory 1: First Sight recorded in your Journal. Next objective: head out to BPUT Park and look for a chance to get her number.',
      onEnter: (s) => {
        s.unlockMemory(CHAPTER_1_MEMORIES.firstSight);
        s.completeQuest(CHAPTER_1_QUESTS.firstSight.id);
        s.startQuest(CHAPTER_1_QUESTS.beeNotes);
        s.setTimePeriod('afternoon');
        s.setFlag('ch1_stage', 'bee_notes');
      },
    },
  ];
}

/**
 * Memory 2 Dialogue: Asking Anya for Basic Electrical Engineering notes as an excuse
 * to get her number (triggered when Rocky speaks to Anya at BPUT Park).
 */
export function buildMemory2Dialogue(story) {
  return [
    {
      speaker: 'BPUT Park',
      text: 'You spot Anya near the shaded walkway in BPUT Park. You have been wanting to get her phone number — maybe Basic Electrical Engineering notes could be a natural excuse.',
    },
    {
      speaker: 'Rocky',
      text: 'How should you bring it up?',
      choices: [
        {
          label: 'Ask her for Basic Electrical Engineering notes.',
          setFlags: { ch1_bee_approach: 'direct' },
          next: [
            {
              speaker: 'Anya',
              text: 'Basic Electrical Engineering? Sure, I have the notes as a PDF. Share your number and I will send them over.',
            },
          ],
        },
        {
          label: 'Mention switching from ECE to CSE, then ask for the BEE notes.',
          setFlags: { ch1_bee_approach: 'branch_context' },
          next: [
            {
              speaker: 'Anya',
              text: 'Right, after the ECE to CSE upgrade catching up on BEE takes a bit. Give me your number — I can send you the PDF notes.',
            },
          ],
        },
      ],
    },
    {
      speaker: 'Rocky (Thought)',
      text: 'The BEE notes excuse worked smoothly. You exchange numbers and wait for the PDF to arrive.',
    },
    {
      speaker: 'Memory Unlocked',
      text: 'Memory 2: The BEE Notes Excuse recorded in your Journal. Next objective: head to BPUT Canteen or Rocky\'s study desk in Himalaya Hall when the PDF arrives.',
      onEnter: (s) => {
        s.unlockMemory(CHAPTER_1_MEMORIES.beeNotes);
        s.completeQuest(CHAPTER_1_QUESTS.beeNotes.id);
        s.startQuest(CHAPTER_1_QUESTS.dec6Stickers);
        s.setTimePeriod('evening');
        s.setFlag('ch1_stage', 'dec6_stickers');
      },
    },
  ];
}

/**
 * Memory 3 Dialogue: December 6, 2022 — PDF arrives, Gojo sticker reply, anime sticker back,
 * pretending not to know she watches anime despite seeing her watch it in class.
 */
export function buildMemory3Dialogue(story) {
  return [
    {
      speaker: 'December 6, 2022',
      text: 'Your phone buzzes. Anya has sent over the Basic Electrical Engineering notes PDF.',
    },
    {
      speaker: 'Rocky (Phone)',
      text: 'How do you reply to the PDF?',
      choices: [
        {
          label: 'Send a Gojo sticker.',
          setFlags: { ch1_gojo_reply: 'sticker_only' },
          next: [
            {
              speaker: 'December 6, 2022',
              text: 'You reply with a Gojo sticker. A moment later, Anya sends back another anime sticker of her own.',
            },
          ],
        },
        {
          label: 'Thank her for the BEE notes and send a Gojo sticker.',
          setFlags: { ch1_gojo_reply: 'thanks_and_sticker' },
          next: [
            {
              speaker: 'December 6, 2022',
              text: 'Right after your Gojo sticker, Anya replies with another anime sticker.',
            },
          ],
        },
      ],
    },
    {
      speaker: 'Rocky (Thought)',
      text: 'You have already seen her watching anime in class before, so you already know — but this is a great opening.',
      choices: [
        {
          label: 'Pretend you did not know and ask if she watches anime.',
          setFlags: { ch1_anime_act: 'acted_surprised' },
          next: [
            {
              speaker: 'Anya (Chat)',
              text: 'She confirms that yes, she watches anime — and just like that, the conversation opens up easily.',
            },
          ],
        },
        {
          label: 'Play it casual and ask about the anime sticker as if it is news to you.',
          setFlags: { ch1_anime_act: 'played_casual' },
          next: [
            {
              speaker: 'Anya (Chat)',
              text: 'She confirms she watches anime, completely unaware you had already noticed her watching it in class.',
            },
          ],
        },
      ],
    },
    {
      speaker: 'Chapter 1 Complete',
      text: 'Memory 3: December 6, 2022 recorded in your Journal! Chapter 2: The Midnight Proposal is now unlocked — check your Journal or return to Himalaya Hall.',
      onEnter: (s) => {
        s.unlockMemory(CHAPTER_1_MEMORIES.dec6Stickers);
        s.completeQuest(CHAPTER_1_QUESTS.dec6Stickers.id);
        s.setFlag('chapter_1_completed', true);
        s.setFlag('ch1_stage', 'completed');
        ensureChapter2Unlocked(s);
      },
    },
  ];
}
