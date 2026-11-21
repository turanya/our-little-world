import NPC from './NPC.js';
import {
  CHAPTER_1_MEMORIES,
  buildMemory1Dialogue,
  buildMemory2Dialogue,
  buildMemory3Dialogue,
} from '../../data/storyChapter1.js';
import {
  CHAPTER_3_MEMORIES,
  buildChapter3LeadInDialogue,
  buildChapter3PromptPhoneDialogue,
} from '../../data/storyChapter3.js';
import { CHAPTER_4_MEMORIES } from '../../data/storyChapter4.js';
import { CHAPTER_5_MEMORIES } from '../../data/storyChapter5.js';
import { getAnyaOutfitComment } from '../../data/wardrobeData.js';

/**
 * Anya Entity
 * NON-PLAYABLE CHARACTER (NPC) in Our Little World:
 * - Fair skin and delicate round face
 * - Thin, silky black hair reaching almost her waist
 * - Brown elbow-length shirt & beige baggy trousers
 * - Approx 5'6" proportions
 * - Drives Chapter 1–5 story interactions, Campus Walk-Together Mode (post June 5, 2023),
 *   Hanuman Vatika exploration, and Plutone Mall date alongside Rocky.
 */
export default class Anya extends NPC {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {string} [initialFacing='down']
   */
  constructor(scene, x, y, initialFacing = 'down') {
    super(scene, x, y, 'anya', {
      id: 'anya',
      name: 'Anya',
      animPrefix: 'anya',
      interactionRadius: 56,
      facingDirection: initialFacing,
      dialogues: [
        ["Hi Rocky! See you around BPUT campus."]
      ],
    });

    this.sceneContext = 'campus'; // 'campus' | 'hanuman_vatika'
    this.body.setSize(16, 10);
    this.body.setOffset(8, 22);
  }

  setContext(context) {
    this.sceneContext = context || 'campus';
  }

  /**
   * Resolves Anya's active Chapter 1–4 dialogue, Walk-Together Mode toggle
   * (strictly gated behind relationship_official === true), and Hanuman Vatika options.
   */
  getDialogueForStory(story) {
    // Inside Plutone Mall — date atmosphere & cinema / food court reflection
    if (this.sceneContext === 'plutone_mall') {
      const hasMem7 = story.hasMemory(CHAPTER_5_MEMORIES.plutoneMallDate.id);
      const isWatched = story.hasFlag('pm_watched_movie');
      return [
        {
          speaker: 'Anya',
          text: hasMem7
            ? 'That was such a nice date, Rocky. Watching Moana 2 and grabbing food at the food court was really fun!'
            : isWatched
              ? "Moana 2 was great! Now let's head over to the food court to grab something tasty to eat."
              : "Let's head over to the cinema box office to catch Moana 2!",
        },
      ];
    }

    // Inside Hanuman Vatika — peaceful atmosphere only (no fabricated historical dialogue)
    if (this.sceneContext === 'hanuman_vatika') {
      const hasMem6 = story.hasMemory(CHAPTER_4_MEMORIES.hanumanVatikaDate.id);
      return [
        {
          speaker: 'Hanuman Vatika (Peaceful Atmosphere)',
          text: hasMem6
            ? 'Anya walks peacefully alongside you through the calm garden grounds of Hanuman Vatika.'
            : 'Anya is exploring the peaceful temple gardens beside you. Visit a couple of quiet spots around Hanuman Vatika and then pause at the Quiet Garden Bench.',
        },
      ];
    }

    // Chapter 1 — Memory 1: First Sight (CUPGS Classroom A)
    if (!story.hasMemory(CHAPTER_1_MEMORIES.firstSight.id)) {
      return buildMemory1Dialogue(story);
    }

    // Chapter 1 — Memory 2: The BEE Notes Excuse (BPUT Park)
    if (!story.hasMemory(CHAPTER_1_MEMORIES.beeNotes.id)) {
      return buildMemory2Dialogue(story);
    }

    // Chapter 1 — Memory 3: December 6, 2022 (BPUT Canteen)
    if (!story.hasMemory(CHAPTER_1_MEMORIES.dec6Stickers.id)) {
      return buildMemory3Dialogue(story);
    }

    // Chapter 3 — June 5, 2023 Lead-In & Message Trigger
    if (
      story.hasFlag('chapter_2_completed') &&
      !story.hasMemory(CHAPTER_3_MEMORIES.june5Relationship.id)
    ) {
      if (!story.hasFlag('ch3_leadin_done')) {
        return buildChapter3LeadInDialogue(story);
      }
      return buildChapter3PromptPhoneDialogue();
    }

    // Post-June 5, 2023 (relationship_official === true):
    // Offer Campus Walk-Together Mode toggle + Travel to Hanuman Vatika (Chapter 4) & Plutone Mall (Chapter 5)
    if (story.isWalkTogetherUnlocked && story.isWalkTogetherUnlocked()) {
      const walking = story.isWalkTogetherActive();
      const hasMem6 = story.hasMemory(CHAPTER_4_MEMORIES.hanumanVatikaDate.id);
      const hasMem7 = story.hasMemory(CHAPTER_5_MEMORIES.plutoneMallDate.id);
      const canVisitMall =
        hasMem6 ||
        story.hasFlag('chapter_4_completed') ||
        (story.getChapter ? story.getChapter().number >= 5 : false);
      const greeting = hasMem7
        ? 'Good seeing you, Rocky. Watching Moana 2 at Plutone Mall was wonderful — want to stroll around campus?'
        : hasMem6
          ? 'Good seeing you, Rocky. Hanuman Vatika was so peaceful — want to stroll around campus?'
          : 'Still feels good knowing June 5, 2023 made it official. What would you like to do, Rocky?';

      const choices = [
        walking
          ? {
              label: 'Pause our campus walk for now',
              onSelect: (s) => {
                s.setWalkTogether(false);
              },
              next: [
                'Sounds good, Rocky. I will catch up with you around CUPGS, BPUT Park, or the canteen later!',
              ],
            }
          : {
              label: 'Walk around campus together (BPUT Park, CUPGS & Canteen)',
              onSelect: (s) => {
                s.setWalkTogether(true);
              },
              next: [
                'Lead the way, Rocky! I will walk right alongside you around campus (press [F] or talk to me anytime to end the walk).',
              ],
            },
        {
          label: hasMem6
            ? 'Visit Hanuman Vatika together again'
            : 'Head to Hanuman Vatika together (First Date — Hanuman Puja)',
          transition: {
            targetScene: 'HanumanVatikaScene',
            returnX: 85 * 32,
            returnY: 19 * 32,
            returnDirection: 'left',
          },
        },
        ...(canVisitMall
          ? [
              {
                label: hasMem7
                  ? 'Visit Plutone Mall together again'
                  : 'Head to Plutone Mall together (Date: Moana 2 & Food Court)',
                transition: {
                  targetScene: 'PlutoneMallScene',
                  spawnX: 16 * 32,
                  spawnY: 20.5 * 32,
                  direction: 'up',
                  returnX: 85 * 32,
                  returnY: 19 * 32,
                  returnDirection: 'left',
                },
              },
            ]
          : []),
        {
          label: 'Ask Anya what she thinks of your outfit',
          next: [
            getAnyaOutfitComment(story.getCustomOutfit ? story.getCustomOutfit() : null),
          ],
        },
        {
          label: 'Just saying hi',
          next: ['See you around BPUT campus, Rocky!'],
        },
      ];

      return [
        {
          speaker: 'Anya',
          text: greeting,
          choices,
        },
      ];
    }

    // Post-Chapter 1 & 2 conditional campus dialogue (before June 5, 2023)
    return [
      {
        condition: { hasMemory: 'mem_4_midnight_proposal', notMemory: 'mem_5_june5_relationship' },
        text: "Good seeing you around campus, Rocky. And just so you know — deleted messages really do stay visible on my other account!",
      },
      {
        condition: { flag: 'rocky_outfit', equals: 'formal' },
        text: "Looking sharp in the formal shirt today, Rocky!",
      },
      {
        condition: { flag: 'ch1_anime_act', equals: 'acted_surprised' },
        text: "Still laughing about the Gojo sticker after those BEE notes. Good to know someone else in CSE watches anime.",
      },
      {
        condition: { flag: 'ch1_anime_act', equals: 'played_casual' },
        text: "Those BEE notes turned into a pretty fun sticker exchange. Glad we both ended up in CSE after the upgrade.",
      },
      "See you around CUPGS and BPUT campus, Rocky!",
    ];
  }
}
