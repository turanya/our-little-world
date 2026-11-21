/**
 * HimalayaInteriorMap.js
 * Modular walkable interior map for Himalaya Hall of Residence (Boys' Hostel).
 *
 * Includes:
 * - Hostel entrance vestibule & main corridor with exit back to BPUT Campus
 * - Rocky's personal hostel room (bed, study desk, chair, books, functional wardrobe, rug, poster, plant)
 * - Adjacent hostel common room & upper-floor stairs
 * - Permanently sealed connecting doors on the east corridor wall facing Ganga Hall (Girls' Hostel)
 *   enforcing historical gender separation — Rocky can never cross into Ganga Hall.
 */

import { CHAPTER_1_MEMORIES, buildMemory3Dialogue } from '../../data/storyChapter1.js';
import { CHAPTER_2_MEMORIES } from '../../data/storyChapter2.js';
import { CHAPTER_3_MEMORIES } from '../../data/storyChapter3.js';

function formatPeriodLabel(period) {
  if (!period) return 'Morning';
  return period.charAt(0).toUpperCase() + period.slice(1);
}

export const HIMALAYA_INT_CONFIG = {
  cols: 26,
  rows: 18,
  tileSize: 32,
};

export const HIMALAYA_INT_WIDTH = HIMALAYA_INT_CONFIG.cols * HIMALAYA_INT_CONFIG.tileSize;   // 832 px
export const HIMALAYA_INT_HEIGHT = HIMALAYA_INT_CONFIG.rows * HIMALAYA_INT_CONFIG.tileSize; // 576 px

export default class HimalayaInteriorMap {
  constructor(scene, returnData = null) {
    this.scene = scene;
    this.returnData = returnData || {
      spawnX: 4.2 * 32,
      spawnY: 34.5 * 32,
      direction: 'left',
    };

    this.groundLayer = scene?.add?.container(0, 0)?.setDepth(0) || null;
    this.wallLayer = scene?.add?.container(0, 0)?.setDepth(10) || null;
    this.furnitureLayer = scene?.add?.container(0, 0)?.setDepth(20) || null;
    this.obstaclesGroup = scene?.physics?.add?.staticGroup() || null;
    this.interactables = [];

    this.initInteractables();
  }

  getSpawnPoint() {
    const ts = HIMALAYA_INT_CONFIG.tileSize;
    return {
      x: 8 * ts,
      y: 14 * ts,
      direction: 'up',
    };
  }

  getWindowSunbeams() {
    const ts = HIMALAYA_INT_CONFIG.tileSize;
    return [
      { x: 5 * ts, y: 2 * ts, width: 32, height: 72 },
      { x: 18 * ts, y: 2 * ts, width: 32, height: 72 },
      { x: 22 * ts, y: 2 * ts, width: 32, height: 72 },
    ];
  }

  build() {
    this.buildFloors();
    this.buildWallsAndSealedDoor();
    this.buildRoomsAndCorridor();
  }

  buildFloors() {
    if (!this.scene?.add || !this.groundLayer) return;
    const ts = HIMALAYA_INT_CONFIG.tileSize;

    // Rocky's Personal Hostel Room Floor (warm wood: cols 1..13, rows 2..9)
    const rockyFloor = this.scene.add
      .tileSprite(1 * ts, 2 * ts, 13 * ts, 8 * ts, 'tile_wood')
      .setOrigin(0, 0);

    // Hostel Common Room Floor (warm wood: cols 15..24, rows 2..9)
    const commonFloor = this.scene.add
      .tileSprite(15 * ts, 2 * ts, 10 * ts, 8 * ts, 'tile_wood')
      .setOrigin(0, 0);

    // Main Hostel Corridor Floor (cols 1..24, rows 10..16)
    const corridorFloor = this.scene.add
      .tileSprite(1 * ts, 10 * ts, 24 * ts, 7 * ts, 'tile_corridor')
      .setOrigin(0, 0);

    // Cozy Woven Rug inside Rocky's Room
    const rug = this.scene.add.image(6.2 * ts, 5.5 * ts, 'int_hostel_rug').setOrigin(0, 0);

    // Exit Doormats at Main Hostel Entrance (cols 7..8, row 15)
    const matL = this.scene.add.image(7 * ts, 15 * ts, 'int_doormat').setOrigin(0, 0);
    const matR = this.scene.add.image(8 * ts, 15 * ts, 'int_doormat').setOrigin(0, 0);

    this.groundLayer.add([rockyFloor, commonFloor, corridorFloor, rug, matL, matR]);
  }

  buildWallsAndSealedDoor() {
    if (!this.scene?.add || !this.wallLayer) return;
    const { cols, rows, tileSize: ts } = HIMALAYA_INT_CONFIG;

    // 1. North Exterior Wall (rows 0..1) with windows
    for (let c = 0; c < cols; c++) {
      this.scene.add.image(c * ts, 0, 'tile_wall_top').setOrigin(0, 0).setDepth(2);
      const isWindow = c === 5 || c === 18 || c === 22;
      this.scene.add
        .image(c * ts, ts, isWindow ? 'tile_window' : 'tile_wall_interior')
        .setOrigin(0, 0)
        .setDepth(3);
    }
    this.addObstacle(0, 0, HIMALAYA_INT_WIDTH, 2 * ts);

    // 2. West Perimeter Wall (col 0)
    for (let r = 1; r < rows; r++) {
      this.scene.add.image(0, r * ts, 'tile_wall_top').setOrigin(0, 0).setDepth(r * ts);
    }
    this.addObstacle(0, 0, ts, HIMALAYA_INT_HEIGHT);

    // 3. East Perimeter Wall (col 25) — Connects Physically to Ganga Hall (Girls' Hostel)!
    //    Displays the permanently sealed steel-barred connecting doors at rows 12..13.
    for (let r = 1; r < rows; r++) {
      if (r === 12 || r === 13) {
        // Permanently closed connecting door to Ganga Hall visible from Himalaya Hall side
        this.scene.add
          .image((cols - 1) * ts, r * ts, 'bput_locked_door')
          .setOrigin(0, 0)
          .setDepth(r * ts + 20);
      } else {
        this.scene.add
          .image((cols - 1) * ts, r * ts, 'tile_wall_top')
          .setOrigin(0, 0)
          .setDepth(r * ts);
      }
    }
    // Completely solid impenetrable collision along the entire East wall (Rocky can NEVER enter Ganga Hall)
    this.addObstacle((cols - 1) * ts, 0, ts, HIMALAYA_INT_HEIGHT);

    // Clear historical sign plaque above the sealed connecting door
    this.scene.add
      .text((cols - 1.5) * ts, 11.4 * ts, 'SEALED DOOR\n(GANGA HALL)', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '8px',
        color: '#f7c2c2',
        fontStyle: 'bold',
        backgroundColor: '#3d191ee6',
        padding: { x: 4, y: 2 },
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(14 * ts + 40);

    // 4. South Perimeter Wall (rows 16..17) with Hostel Main Exit Doorway at cols 7..8
    for (let c = 1; c < cols - 1; c++) {
      if (c === 7 || c === 8) continue;
      this.scene.add.image(c * ts, 16 * ts, 'tile_wall_interior').setOrigin(0, 0).setDepth(16 * ts + 20);
      this.scene.add.image(c * ts, 17 * ts, 'tile_wall_top').setOrigin(0, 0).setDepth(17 * ts + 20);
      this.addObstacle(c * ts, 16 * ts + 6, ts, 2 * ts - 6);
    }
    // Solid stop at doorway threshold bottom
    this.addObstacle(7 * ts, 16 * ts + 24, 2 * ts, ts);

    this.scene.add
      .text(8 * ts, 16 * ts + 14, 'EXIT TO BPUT CAMPUS', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '8.5px',
        color: '#fdf6e2',
        fontStyle: 'bold',
        backgroundColor: '#1a162bd9',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(17 * ts + 40);

    // 5. Partition Wall between Rocky's Room & Common Room (col 14, rows 2..9)
    for (let r = 2; r <= 9; r++) {
      this.scene.add.image(14 * ts, r * ts, 'tile_wall_interior').setOrigin(0, 0).setDepth(r * ts + 10);
    }
    this.addObstacle(14 * ts, 2 * ts, ts, 8 * ts);

    // 6. Corridor Wall (row 10) with Room Doorways:
    //    - Rocky's Room Entrance at cols 7..8
    //    - Common Room Entrance at cols 19..20
    for (let c = 1; c < cols - 1; c++) {
      if (c === 7 || c === 8 || c === 19 || c === 20) continue;
      const x = c * ts;
      const y = 10 * ts;
      this.scene.add.image(x, y, 'tile_wall_interior').setOrigin(0, 0).setDepth(y + 10);
      this.addObstacle(x, y + 6, ts, ts - 6);
    }

    const addDoorPlaque = (col, row, label) => {
      this.scene.add
        .text(col * ts, row * ts + 6, label, {
          fontFamily: '"Courier New", Courier, monospace',
          fontSize: '9px',
          color: '#fdf6e2',
          fontStyle: 'bold',
          backgroundColor: '#2d5748e6',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(row * ts + 40);
    };
    addDoorPlaque(8, 10, "ROCKY'S ROOM");
    addDoorPlaque(20, 10, 'COMMON ROOM');
  }

  buildRoomsAndCorridor() {
    if (!this.scene?.add) return;
    const ts = HIMALAYA_INT_CONFIG.tileSize;

    // --- ROCKY'S PERSONAL HOSTEL ROOM (cols 1..13, rows 2..9) ---
    // 1. Rocky's Single Hostel Bed (West corner: col 2, row 2.2)
    this.scene.add.image(2 * ts, 2.2 * ts, 'int_hostel_bed').setOrigin(0, 0).setDepth(3.6 * ts);
    this.addObstacle(2 * ts + 2, 2.2 * ts + 6, 32, 44);

    // 2. Wall Poster / Personal Pinboard above Rocky's Study Desk
    this.scene.add.image(7.4 * ts, 1.15 * ts, 'int_wall_poster').setOrigin(0, 0).setDepth(2 * ts + 5);

    // 3. Rocky's Study Desk, Lamp, Books & Chair (North-center: col 6.5, row 2.2)
    this.scene.add.image(6.5 * ts, 2.2 * ts, 'int_study_desk').setOrigin(0, 0).setDepth(3.2 * ts);
    this.addObstacle(6.5 * ts + 2, 2.2 * ts + 8, 44, 24);

    // 4. Functional Hostel Wardrobe / Almirah (Northeast corner: col 10.5, row 1.9)
    this.scene.add.image(10.5 * ts, 1.9 * ts, 'int_wardrobe').setOrigin(0, 0).setDepth(3.3 * ts);
    this.addObstacle(10.5 * ts + 2, 1.9 * ts + 14, 32, 30);

    // 5. Personal Bookshelf along east interior wall (col 12.8, row 5)
    this.scene.add.image(12.8 * ts, 5 * ts, 'prop_bookshelf').setOrigin(0, 0).setDepth(6.3 * ts);
    this.addObstacle(12.8 * ts + 2, 5 * ts + 16, 28, 28);

    // 6. Potted Plant decoration in southwest corner of Rocky's room
    this.scene.add.image(1.4 * ts, 7.6 * ts, 'int_potted_plant').setOrigin(0, 0).setDepth(8.5 * ts);
    this.addObstacle(1.4 * ts + 4, 7.6 * ts + 14, 16, 14);

    // --- HOSTEL COMMON ROOM (cols 15..24, rows 2..9) ---
    this.scene.add.image(17 * ts, 4.5 * ts, 'int_dining_table').setOrigin(0, 0).setDepth(5.4 * ts);
    this.addObstacle(17 * ts + 4, 4.5 * ts + 6, 40, 22);

    this.scene.add.image(21 * ts, 4.5 * ts, 'int_dining_table').setOrigin(0, 0).setDepth(5.4 * ts);
    this.addObstacle(21 * ts + 4, 4.5 * ts + 6, 40, 22);

    this.scene.add.image(15.2 * ts, 2.1 * ts, 'prop_bookshelf').setOrigin(0, 0).setDepth(3.4 * ts);
    this.addObstacle(15.2 * ts + 2, 2.1 * ts + 16, 28, 28);

    this.scene.add.image(23.5 * ts, 7.6 * ts, 'int_potted_plant').setOrigin(0, 0).setDepth(8.5 * ts);
    this.addObstacle(23.5 * ts + 4, 7.6 * ts + 14, 16, 14);

    // --- HOSTEL CORRIDOR (cols 1..24, rows 10..15) ---
    // Upper-Floor Hostel Staircase (West corridor: cols 1..2, rows 11..13)
    for (let r = 11; r <= 13; r++) {
      this.scene.add.image(1 * ts, r * ts, 'int_stairs').setOrigin(0, 0).setDepth(r * ts + 8);
      this.scene.add.image(2 * ts, r * ts, 'int_stairs').setOrigin(0, 0).setDepth(r * ts + 8);
    }
    this.scene.add
      .text(2 * ts, 11 * ts - 4, 'STAIRS UP', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '8.5px',
        color: '#fdf6e2',
        fontStyle: 'bold',
        backgroundColor: '#1a162bd9',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(14 * ts);
    this.addObstacle(1 * ts, 11 * ts, 2 * ts, 2 * ts + 12);

    // Corridor Notice Board
    this.scene.add.image(12 * ts, 10 * ts + 12, 'prop_bulletin').setOrigin(0, 0).setDepth(10 * ts + 32);
    this.addObstacle(12 * ts + 4, 10 * ts + 20, 24, 16);

    // Corridor Water Cooler
    this.scene.add.image(15.5 * ts, 10 * ts + 8, 'int_water_cooler').setOrigin(0, 0).setDepth(11.3 * ts);
    this.addObstacle(15.5 * ts + 6, 10 * ts + 22, 20, 20);

    // Corridor Bench
    this.scene.add.image(14 * ts, 14.3 * ts, 'prop_bench').setOrigin(0, 0).setDepth(15 * ts);
    this.addObstacle(14 * ts + 4, 14.3 * ts + 14, 40, 14);
  }

  addObstacle(x, y, width, height) {
    if (!this.obstacleRects) this.obstacleRects = [];
    this.obstacleRects.push({ x, y, width, height });
    if (!this.scene?.physics || !this.obstaclesGroup) return;
    const zone = this.scene.add.zone(x + width / 2, y + height / 2, width, height);
    this.scene.physics.add.existing(zone, true);
    this.obstaclesGroup.add(zone);
  }

  initInteractables() {
    const ts = HIMALAYA_INT_CONFIG.tileSize;

    this.interactables = [
      {
        id: 'himalaya_exit',
        x: 8 * ts,
        y: 15.5 * ts,
        radius: 44,
        title: 'Himalaya Hall Main Exit',
        prompt: 'Exit to BPUT Campus',
        transition: {
          targetScene: 'CollegeScene',
          spawnX: this.returnData.spawnX,
          spawnY: this.returnData.spawnY,
          direction: this.returnData.direction || 'left',
        },
      },
      {
        id: 'rocky_wardrobe',
        x: 11.1 * ts,
        y: 3.6 * ts,
        radius: 44,
        title: "Rocky's Wardrobe",
        prompt: 'Change Outfit',
        getDialogue: (story, player) => {
          const current = player?.outfit === 'formal' ? 'Formal Shirt & Trousers' : 'Casual T-Shirt & Track Pants';
          return [
            {
              text: `Rocky's hostel almirah. Currently wearing: ${current}. Choose an outfit:`,
              choices: [
                {
                  label: 'Casual Outfit (T-Shirt & Track Pants)',
                  onSelect: (s) => {
                    s.setOutfit('casual');
                    if (player && player.setOutfit) player.setOutfit('casual');
                  },
                  next: [
                    'Rocky changed into his comfortable olive T-shirt and dark track pants.',
                  ],
                },
                {
                  label: 'Formal Outfit (Oxford Blue Shirt & Trousers)',
                  onSelect: (s) => {
                    s.setOutfit('formal');
                    if (player && player.setOutfit) player.setOutfit('formal');
                  },
                  next: [
                    'Rocky put on his crisp oxford blue formal shirt, tailored trousers, and watch.',
                  ],
                },
                {
                  label: 'Keep Current Outfit',
                  next: ['You close the wardrobe door neatly.'],
                },
              ],
            },
          ];
        },
      },
      {
        id: 'rocky_bed',
        x: 3.1 * ts,
        y: 3.8 * ts,
        radius: 46,
        title: "Rocky's Bed",
        prompt: 'Rest at Bed',
        getDialogue: (story) => {
          const current = story ? story.getTimePeriod() : 'morning';
          const next = story ? story.getNextTimePeriod() : 'afternoon';
          const currentLabel = formatPeriodLabel(current);
          const nextLabel = formatPeriodLabel(next);

          return [
            {
              text: `A tidy single hostel bed. It is currently ${currentLabel}. Would you like to rest until ${nextLabel}?`,
              choices: [
                {
                  label: `Rest until ${nextLabel}`,
                  onSelect: (s) => {
                    s.advanceTimePeriod();
                  },
                  next: [
                    `You rested for a while in Himalaya Hall. It is now ${nextLabel}.`,
                  ],
                },
                {
                  label: 'Not right now',
                  next: ['You decide to stay up a bit longer.'],
                },
              ],
            },
          ];
        },
      },
      {
        id: 'rocky_desk',
        x: 7.2 * ts,
        y: 3.6 * ts,
        radius: 44,
        title: "Rocky's Study Desk",
        prompt: 'Check Desk & Phone',
        getDialogue: (story) => {
          // Chapter 1 — Memory 3 trigger (Dec 6, 2022)
          if (
            story &&
            story.hasMemory(CHAPTER_1_MEMORIES.beeNotes.id) &&
            !story.hasMemory(CHAPTER_1_MEMORIES.dec6Stickers.id)
          ) {
            return buildMemory3Dialogue(story);
          }

          // Chapter 2 — Memory 4 trigger (Dec 11, 2022 — 12:00 AM Midnight Proposal)
          if (
            story &&
            story.hasFlag('chapter_1_completed') &&
            !story.hasMemory(CHAPTER_2_MEMORIES.midnightProposal.id)
          ) {
            const period = story.getTimePeriod();
            if (period !== 'evening') {
              return [
                `Your phone rests beside your notebooks on the desk. It is still ${formatPeriodLabel(period)}.`,
                'Rest at your bed until Evening when you are ready for the midnight message on December 11, 2022.',
              ];
            }

            return [
              {
                text: 'It is late on the night of December 11, 2022. Your phone screen lights up quietly on the study desk as midnight approaches.',
                choices: [
                  {
                    label: 'Pick up phone (December 11, 12:00 AM)',
                    onSelect: (s) => {
                      s.openPhoneSession('midnight_proposal', { replay: false });
                    },
                  },
                  {
                    label: 'Wait a moment',
                    next: ['You leave the phone on the desk for now.'],
                  },
                ],
              },
            ];
          }

          // Chapter 3 — Memory 5 trigger (June 5, 2023 — Anya's Proposal)
          if (
            story &&
            story.hasFlag('chapter_2_completed') &&
            !story.hasMemory(CHAPTER_3_MEMORIES.june5Relationship.id)
          ) {
            if (!story.hasFlag('ch3_leadin_done')) {
              return [
                'Your phone sits quietly beside your textbooks on the desk.',
                'Head out to campus and catch up with Anya first — check your Journal [J] to see whether she is at CUPGS, BPUT Park, or BPUT Canteen.',
              ];
            }

            return [
              {
                text: 'June 5, 2023. Your phone lights up on Rocky\'s study desk with a new message from Anya.',
                choices: [
                  {
                    label: 'Read Anya\'s message (June 5, 2023)',
                    onSelect: (s) => {
                      s.openPhoneSession('june5_proposal', { replay: false });
                    },
                  },
                  {
                    label: 'Wait a moment',
                    next: ['You leave the phone on the desk for now.'],
                  },
                ],
              },
            ];
          }

          return [
            'Engineering textbooks, handwritten lecture notes, and a small study lamp sit neatly organized on the desk.',
            {
              condition: { flag: 'rocky_outfit', equals: 'formal' },
              text: 'Everything is set if you need to head to a formal seminar or presentation at CUPGS.',
            },
          ];
        },
      },
      {
        id: 'rocky_bookshelf',
        x: 12.8 * ts,
        y: 6 * ts,
        radius: 40,
        title: 'Room Bookshelf',
        prompt: 'Browse Books',
        dialogue: [
          'Course reference books, notebooks, and a few personal paperbacks lined along the shelf.',
        ],
      },
      {
        id: 'himalaya_sealed_door',
        x: 24.4 * ts,
        y: 13 * ts,
        radius: 52,
        title: 'Permanently Closed Connecting Door',
        prompt: 'Inspect Sealed Door',
        dialogue: [
          'This heavy connecting door physically joins Himalaya Hall (Boys\' Hostel) and Ganga Hall (Girls\' Hostel).',
          'It is permanently locked and sealed from both sides. Neither gender is permitted to enter the other hostel.',
        ],
      },
      {
        id: 'himalaya_notice_board',
        x: 12.5 * ts,
        y: 11.5 * ts,
        radius: 40,
        title: 'Himalaya Hall Notice Board',
        prompt: 'Read Hostel Notices',
        dialogue: [
          'Himalaya Hall of Residence (Boys\' Hostel) — Mess timings, gate hours, and warden circulars are posted here.',
        ],
      },
      {
        id: 'himalaya_stairs',
        x: 2 * ts,
        y: 13.5 * ts,
        radius: 44,
        title: 'Hostel Staircase',
        prompt: 'Check Stairs',
        dialogue: [
          'Stairs leading to the upper hostel rooms of Himalaya Hall.',
        ],
      },
    ];
  }

  getZoneAt(playerX, playerY) {
    const ts = HIMALAYA_INT_CONFIG.tileSize;
    const col = playerX / ts;
    const row = playerY / ts;

    if (row < 10) {
      return col < 14 ? "Himalaya Hall — Rocky's Room" : 'Himalaya Hall — Common Room';
    }
    if (col >= 22.5) {
      return 'Himalaya Hall — Sealed Ganga Connector';
    }
    return 'Himalaya Hall — Main Corridor';
  }

  getNearbyInteractable(playerX, playerY) {
    let closest = null;
    let minDist = Infinity;

    for (const item of this.interactables) {
      const dist = Math.hypot(playerX - item.x, playerY - item.y);
      if (dist <= item.radius && dist < minDist) {
        minDist = dist;
        closest = item;
      }
    }

    return closest;
  }
}
