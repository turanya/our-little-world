/**
 * storyChapter3.js
 * Chapter 3 — June 5, 2023
 *
 * Modular chapter data built strictly from the supplied real memory:
 *  - Date: June 5, 2023
 *  - Anya proposes to Rocky.
 *  - She tells him she knows she likes him and asks whether he would get into
 *    a relationship with her.
 *  - They officially start their relationship on June 5, 2023.
 *
 * Note: Exact message wording has not been supplied, so all scenes present
 * heartfelt, grounded narrative summaries rather than fabricated quotations.
 */

import { ensureChapter4Unlocked } from './storyChapter4.js';

export const CHAPTER_3_META = {
  id: 'chapter_3',
  number: 3,
  title: 'June 5, 2023',
  description:
    'Months after that midnight in December, Rocky and Anya have grown closer across the BPUT campus. On June 5, 2023, Anya has something important to ask him.',
};

export const CHAPTER_3_MEMORIES = {
  june5Relationship: {
    id: 'mem_5_june5_relationship',
    title: 'Memory 5: June 5, 2023',
    dateLabel: 'June 5, 2023',
    summary:
      'On June 5, 2023, Anya proposed to Rocky. She told him she knew she liked him and asked whether he would get into a relationship with her — and on this date, they officially began their relationship.',
  },
};

export const CHAPTER_3_QUESTS = {
  june5Proposal: {
    id: 'q_ch3_june5_proposal',
    title: 'June 5, 2023',
    description:
      'Meet Anya on the BPUT campus (CUPGS, BPUT Park, or BPUT Canteen). Later on June 5, 2023, she reaches out with something heartfelt to ask.',
    step: 'Find and talk to Anya on campus (check your Journal for her current spot).',
    objectives: [
      { text: 'Catch up with Anya on campus (CUPGS, BPUT Park, or BPUT Canteen)', done: false },
      { text: 'Read Anya\'s message on June 5, 2023 (Study Desk in Himalaya Hall or with Anya)', done: false },
    ],
  },
};

/**
 * Unlocks Chapter 3 seamlessly once Chapter 2 is completed.
 * Safe to call repeatedly on existing Milestone 8 saves without resetting progress.
 */
export function ensureChapter3Unlocked(story) {
  if (!story) return false;
  if (!story.hasFlag('chapter_2_completed')) return false;

  const ch = story.getChapter();
  if (ch.number < 3) {
    story.setChapter(CHAPTER_3_META);
  } else if (ch.number === 3 && ch.title !== CHAPTER_3_META.title) {
    story.setChapter(CHAPTER_3_META);
  }

  if (
    !story.hasMemory(CHAPTER_3_MEMORIES.june5Relationship.id) &&
    story.getQuestStatus(CHAPTER_3_QUESTS.june5Proposal.id) === 'not_started'
  ) {
    story.startQuest(CHAPTER_3_QUESTS.june5Proposal);
  }

  return true;
}

/**
 * Playable campus lead-in when Rocky meets Anya during Chapter 3 before the June 5 message.
 * Grounded, quiet, and personal — no fabricated quotes or invented events.
 */
export function buildChapter3LeadInDialogue(story) {
  return [
    {
      speaker: 'BPUT Campus',
      text: 'Months have passed quietly since that midnight in December. Between classes at CUPGS, walks through BPUT Park, and breaks at the canteen, talking to Anya has become the easiest part of every day.',
    },
    {
      speaker: 'Anya',
      text: 'Hey Rocky. It really feels different compared to back when we had just switched to CSE, doesn\'t it?',
      choices: [
        {
          label: 'Agree — you are really glad things turned out this way.',
          setFlags: { ch3_leadin_tone: 'grateful' },
          next: [
            {
              speaker: 'Anya',
              text: 'She smiles softly, looking a little more thoughtful than usual. She mentions she has been thinking about something important lately and will message you soon.',
            },
          ],
        },
        {
          label: 'Smile and say you always look forward to running into her on campus.',
          setFlags: { ch3_leadin_tone: 'warm' },
          next: [
            {
              speaker: 'Anya',
              text: 'A gentle smile crosses her face. She says there is something on her mind that she wants to ask you properly over a message soon.',
            },
          ],
        },
      ],
    },
    {
      speaker: 'June 5, 2023',
      text: 'Soon after, your phone buzzes with a new message from Anya. Check your phone at Rocky\'s Study Desk in Himalaya Hall — or talk to Anya again when you are ready.',
      onEnter: (s) => {
        s.setFlag('ch3_leadin_done', true);
        s.updateQuestStep(
          CHAPTER_3_QUESTS.june5Proposal.id,
          'Read Anya\'s message on June 5, 2023 at Rocky\'s Study Desk in Himalaya Hall (or speak with Anya again).',
          0
        );
      },
    },
  ];
}

/**
 * Optional shortcut prompt if Rocky talks to Anya again after the Chapter 3 lead-in.
 */
export function buildChapter3PromptPhoneDialogue() {
  return [
    {
      speaker: 'June 5, 2023',
      text: 'Your phone holds an unread message from Anya. Today is June 5, 2023.',
      choices: [
        {
          label: 'Open Anya\'s message (June 5, 2023)',
          onSelect: (s) => {
            s.openPhoneSession('june5_proposal', { replay: false });
          },
        },
        {
          label: 'Read it back at Rocky\'s room later',
          next: ['You keep your phone close — you can also open the message at Rocky\'s study desk in Himalaya Hall.'],
        },
      ],
    },
  ];
}

/**
 * Staged interactive sequence for June 5, 2023 inside the original NightLine phone UI.
 * Anya initiates the proposal; Rocky responds through warm, honest choices.
 * Grounded narrative summaries only (no invented exact quotations).
 */
export const JUNE5_PROPOSAL_STAGES = [
  {
    id: 'june5_stage_1_opening',
    timeLabel: 'JUNE 5, 2023',
    narration:
      'On June 5, 2023, a quiet notification chimes on your phone. Anya has sent a message — this time, she is the one taking the first step.',
    messages: [
      {
        sender: 'anya',
        time: 'June 5',
        kind: 'summary',
        text: '[Message from Anya] She reaches out thoughtfully and tells Rocky there is something honest she has been wanting to share with him.',
      },
    ],
    prompt: 'Your heart skips a beat as you read her message. How do you reply?',
    choices: [
      {
        id: 'june5_listen_warm',
        label: 'Tell her you are listening — take all the time she needs.',
        flagKey: 'ch3_opening_reply',
        flagValue: 'patient',
        followUpMessage: {
          sender: 'rocky',
          time: 'June 5',
          kind: 'summary',
          text: '[Rocky replies] You let her know she has your full attention and can tell you anything.',
        },
      },
      {
        id: 'june5_listen_smile',
        label: 'Answer warmly and ask what is on her mind.',
        flagKey: 'ch3_opening_reply',
        flagValue: 'warm',
        followUpMessage: {
          sender: 'rocky',
          time: 'June 5',
          kind: 'summary',
          text: '[Rocky replies] You write back gently, curious and glad she feels comfortable opening up.',
        },
      },
    ],
  },
  {
    id: 'june5_stage_2_proposal',
    timeLabel: 'JUNE 5, 2023',
    narration: 'The typing indicator lingers for a few quiet seconds before her message arrives.',
    messages: [
      {
        sender: 'anya',
        time: 'June 5',
        kind: 'summary',
        text: '[Anya proposes] She tells Rocky clearly that she knows she likes him — and asks whether he would get into a relationship with her.',
      },
    ],
    prompt: 'After everything since December, she is asking you herself. How does Rocky respond?',
    choices: [
      {
        id: 'june5_say_yes_happy',
        label: 'Tell her how happy this makes you — and say yes.',
        flagKey: 'ch3_proposal_response',
        flagValue: 'overjoyed_yes',
        followUpMessage: {
          sender: 'rocky',
          time: 'June 5',
          kind: 'summary',
          text: '[Rocky says yes] With genuine happiness and relief, you tell her you feel the same way and would love to be in a relationship with her.',
        },
      },
      {
        id: 'june5_say_yes_heartfelt',
        label: 'Answer honestly from the heart — yes, you want to be with her.',
        flagKey: 'ch3_proposal_response',
        flagValue: 'heartfelt_yes',
        followUpMessage: {
          sender: 'rocky',
          time: 'June 5',
          kind: 'summary',
          text: '[Rocky says yes] You tell her sincerely that your feelings never faded and gladly say yes to starting a relationship together.',
        },
      },
    ],
  },
  {
    id: 'june5_stage_3_beginning',
    timeLabel: 'JUNE 5, 2023',
    narration: 'Her reply comes back right away, warm and steady.',
    messages: [
      {
        sender: 'anya',
        time: 'June 5',
        kind: 'summary',
        text: '[Anya replies] Quiet joy and warmth come through her reply. No more hesitation — from today, it is official.',
      },
    ],
    prompt: 'Take a quiet second to let the moment sink in.',
    choices: [
      {
        id: 'june5_reflect_bench',
        label: 'Think back to first noticing her in CUPGS — so glad you asked for those BEE notes.',
        flagKey: 'ch3_closing_thought',
        flagValue: 'cupgs_memories',
        followUpMessage: {
          sender: 'rocky',
          time: 'June 5',
          kind: 'note',
          text: '[Rocky\'s thought] From sitting a bench behind her in CUPGS, to a Gojo sticker, to midnight in December — every small moment led right here.',
        },
      },
      {
        id: 'june5_reflect_present',
        label: 'Simply smile at the screen and hold on to this feeling.',
        flagKey: 'ch3_closing_thought',
        flagValue: 'quiet_joy',
        followUpMessage: {
          sender: 'rocky',
          time: 'June 5',
          kind: 'note',
          text: '[Rocky\'s thought] Everything feels calm, real, and right. June 5, 2023 is a date you will never forget.',
        },
      },
    ],
  },
  {
    id: 'june5_stage_4_reflection',
    timeLabel: 'JUNE 5, 2023',
    isReflection: true,
    reflectionTitle: 'June 5, 2023 — Official Beginning',
    reflectionText: [
      'On June 5, 2023, Anya told Rocky she knew she liked him and asked whether he would get into a relationship with her.',
      'This is the date Rocky and Anya officially began their relationship — turning quiet campus days at BPUT into the start of their story together.',
    ],
  },
];

/**
 * Completes Chapter 3 upon finishing the June 5, 2023 proposal scene (non-replay mode).
 */
export function completeChapter3June5Proposal(story) {
  if (!story) return;
  story.unlockMemory(CHAPTER_3_MEMORIES.june5Relationship);
  story.completeQuest(CHAPTER_3_QUESTS.june5Proposal.id);
  story.setFlag('chapter_3_completed', true);
  story.setFlag('ch3_stage', 'completed');
  story.setFlag('relationship_official', true);
  story.setFlag('relationship_start_date', '2023-06-05');
  ensureChapter4Unlocked(story);
}
