/**
 * storyChapter2.js
 * Chapter 2 — The Midnight Proposal
 *
 * Modular chapter data built strictly from the supplied real memory:
 *  - Date & Time: December 11, 2022, at 12:00 AM
 *  - Rocky proposed to Anya via a midnight message and said that if she did not
 *    reply, he would delete the message.
 *  - Anya replied that she used another messaging account where deleted messages
 *    still remained visible.
 *  - Anya turned down the proposal kindly and honestly because they had only known
 *    each other for a few days, even though she liked him.
 *  - They did not become a couple on this date; their official relationship begins later.
 */

import { ensureChapter3Unlocked } from './storyChapter3.js';

export const CHAPTER_2_META = {
  id: 'chapter_2',
  number: 2,
  title: 'The Midnight Proposal',
  description:
    'A few days after the BEE notes and anime stickers, Rocky stays up until midnight on December 11, 2022 in Himalaya Hall to send Anya a message.',
};

export const CHAPTER_2_MEMORIES = {
  midnightProposal: {
    id: 'mem_4_midnight_proposal',
    title: 'Memory 4: The Midnight Proposal',
    dateLabel: 'December 11, 2022 • 12:00 AM',
    summary:
      'At midnight on December 11, 2022, Rocky proposed to Anya over a message and added that he would delete it if she did not reply. She amusedly told him she used another account where deleted messages remained visible anyway — and then honestly turned him down because they had only known each other for a few days, even though she liked him.',
  },
};

export const CHAPTER_2_QUESTS = {
  midnightProposal: {
    id: 'q_ch2_midnight_proposal',
    title: 'The Midnight Proposal',
    description:
      'Head back to Rocky\'s hostel room in Himalaya Hall, wait until evening, and check your phone at the study desk at midnight.',
    step: 'Go to Himalaya Hall and enter Rocky\'s Room.',
    objectives: [
      { text: 'Return to Rocky\'s Room in Himalaya Hall', done: false },
      { text: 'Check your phone at Rocky\'s Study Desk in the evening', done: false },
    ],
  },
};

/**
 * Unlocks Chapter 2 seamlessly once Chapter 1 is completed.
 * Safe to call repeatedly on existing Milestone 7 saves without resetting progress.
 */
export function ensureChapter2Unlocked(story) {
  if (!story) return false;
  if (!story.hasFlag('chapter_1_completed')) return false;

  const ch = story.getChapter();
  if (ch.number < 2) {
    story.setChapter(CHAPTER_2_META);
  } else if (ch.number === 2 && ch.title !== CHAPTER_2_META.title) {
    story.setChapter(CHAPTER_2_META);
  }

  if (
    !story.hasMemory(CHAPTER_2_MEMORIES.midnightProposal.id) &&
    story.getQuestStatus(CHAPTER_2_QUESTS.midnightProposal.id) === 'not_started'
  ) {
    story.startQuest(CHAPTER_2_QUESTS.midnightProposal);
  }

  return true;
}

/**
 * Staged interactive sequence for the nostalgic late-night phone messenger
 * (NightLine — original fictional in-game messaging interface).
 * Uses grounded narrative summaries rather than fabricated verbatim quotations.
 */
export const MIDNIGHT_PROPOSAL_STAGES = [
  {
    id: 'stage_1_send',
    timeLabel: '12:00 AM',
    narration:
      'Himalaya Hall is quiet past midnight. The glow of your phone lights up Rocky\'s desk as you type out a message to Anya.',
    messages: [
      {
        sender: 'rocky',
        time: '12:00 AM',
        kind: 'summary',
        text: '[Proposal sent] Rocky tells Anya how he feels and proposes to her right at midnight.',
      },
    ],
    prompt: 'Seconds tick by in silence. What do you add next?',
    choices: [
      {
        id: 'delete_warning_direct',
        label: 'Tell her you will delete the message if she does not reply.',
        flagKey: 'ch2_delete_style',
        flagValue: 'direct',
        followUpMessage: {
          sender: 'rocky',
          time: '12:01 AM',
          kind: 'summary',
          text: '[Follow-up sent] Rocky adds that if she doesn\'t reply, he will just delete the message.',
        },
      },
      {
        id: 'delete_warning_nervous',
        label: 'Nervously add that the message is getting deleted if left unread.',
        flagKey: 'ch2_delete_style',
        flagValue: 'nervous',
        followUpMessage: {
          sender: 'rocky',
          time: '12:01 AM',
          kind: 'summary',
          text: '[Follow-up sent] Feeling the midnight nerves, Rocky says he will delete the proposal if she doesn\'t respond.',
        },
      },
    ],
  },
  {
    id: 'stage_2_deleted_twist',
    timeLabel: '12:02 AM',
    narration: 'Almost immediately, the typing indicator blinks across the screen.',
    messages: [
      {
        sender: 'anya',
        time: '12:02 AM',
        kind: 'summary',
        text: '[Anya replies] She points out that she uses another messaging account where deleted messages still remain visible anyway — deleting it wouldn\'t hide a thing.',
      },
    ],
    prompt: 'Your secret escape plan just failed instantly. How does Rocky react?',
    choices: [
      {
        id: 'react_laugh',
        label: 'Laugh at yourself — completely caught out.',
        flagKey: 'ch2_twist_reaction',
        flagValue: 'laughed',
        followUpMessage: {
          sender: 'rocky',
          time: '12:03 AM',
          kind: 'note',
          text: '[Rocky\'s reaction] A nervous laugh breaks the tension — there is definitely no taking it back now.',
        },
      },
      {
        id: 'react_accept_fate',
        label: 'Accept defeat on the delete plan and wait for her real answer.',
        flagKey: 'ch2_twist_reaction',
        flagValue: 'accepted_fate',
        followUpMessage: {
          sender: 'rocky',
          time: '12:03 AM',
          kind: 'note',
          text: '[Rocky\'s reaction] So much for the backup plan. You take a breath and wait for what she says next.',
        },
      },
    ],
  },
  {
    id: 'stage_3_honest_answer',
    timeLabel: '12:05 AM',
    narration: 'A moment later, Anya writes back thoughtfully and honestly.',
    messages: [
      {
        sender: 'anya',
        time: '12:05 AM',
        kind: 'summary',
        text: '[Anya\'s honest reply] She lets Rocky know kindly that even though she likes him, she cannot say yes right now — they have only known each other for a few days.',
      },
    ],
    prompt: 'Her answer is gentle and genuine. How does Rocky take it?',
    choices: [
      {
        id: 'accept_respectfully',
        label: 'Respect her honesty — it really has only been a few days.',
        flagKey: 'ch2_rejection_reaction',
        flagValue: 'respectful',
        followUpMessage: {
          sender: 'rocky',
          time: '12:06 AM',
          kind: 'note',
          text: '[Rocky\'s reaction] You appreciate how upfront and kind she was. Knowing she likes you still means a lot.',
        },
      },
      {
        id: 'stay_hopeful',
        label: 'Feel a mix of disappointment and warmth knowing she likes you.',
        flagKey: 'ch2_rejection_reaction',
        flagValue: 'warm_hopeful',
        followUpMessage: {
          sender: 'rocky',
          time: '12:06 AM',
          kind: 'note',
          text: '[Rocky\'s reaction] It stings a little, yet the honesty — and the funny deleted-message moment — leaves the night feeling strangely warm.',
        },
      },
    ],
  },
  {
    id: 'stage_4_reflection',
    timeLabel: '12:10 AM',
    isReflection: true,
    reflectionTitle: 'December 11, 2022 — After Midnight',
    reflectionText: [
      'You set the phone back down on the desk in the quiet of Himalaya Hall.',
      'She turned down the proposal tonight because you had only known each other for a few days — and you are not a couple yet. Still, knowing she liked you, and laughing over the backup account that keeps deleted messages visible, made midnight feel honest and unforgettable.',
    ],
  },
];

/**
 * Completes Chapter 2 upon finishing the Midnight Proposal phone scene (non-replay mode).
 */
export function completeChapter2MidnightProposal(story) {
  if (!story) return;
  story.unlockMemory(CHAPTER_2_MEMORIES.midnightProposal);
  story.completeQuest(CHAPTER_2_QUESTS.midnightProposal.id);
  story.setFlag('chapter_2_completed', true);
  story.setFlag('ch2_stage', 'completed');
  ensureChapter3Unlocked(story);
}
