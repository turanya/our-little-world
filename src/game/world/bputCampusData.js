/**
 * bputCampusData.js
 * Modular, data-driven geographical blueprint of the historical BPUT campus
 * (Biju Patnaik University of Technology, Chhend Colony, Rourkela).
 *
 * Coordinates are defined in tile units (32x32 px per tile).
 * World Size: 104 columns x 64 rows = 3328 x 2048 px.
 *
 * Historical accuracy notes:
 * - BPUT is the entire university campus; CUPGS is Rocky & Anya's college inside BPUT.
 * - Ganga Hall of Residence (Girls' Hostel) and Himalaya Hall of Residence (Boys' Hostel,
 *   directly behind Ganga Hall) are physically connected through the building structure,
 *   but their connecting doors are permanently closed (strict gender separation).
 * - No other halls of residence (such as Mahanadi Hall) existed during this period.
 */

export const BPUT_MAP_CONFIG = {
  cols: 104,
  rows: 64,
  tileSize: 32,
};

export const BPUT_WORLD_WIDTH = BPUT_MAP_CONFIG.cols * BPUT_MAP_CONFIG.tileSize;   // 3328 px
export const BPUT_WORLD_HEIGHT = BPUT_MAP_CONFIG.rows * BPUT_MAP_CONFIG.tileSize; // 2048 px

/**
 * Character initial placement (in tile coordinates).
 * Rocky starts at CUPGS; Anya stands nearby outside CUPGS as an NPC.
 */
export const BPUT_SPAWN_POINTS = {
  rocky: { col: 28, row: 20 },
  anya: { col: 31, row: 20 },
};

/**
 * Paved roads matching the satellite map road network.
 * Each rect: { col, row, w, h, orientation: 'h' | 'v' | 'plain' }
 */
export const BPUT_ROADS = [
  // Outer North-South Highway along far east edge (Abhigyan Chowk)
  { col: 97, row: 0, w: 4, h: 64, orientation: 'v' },

  // Main East-West Entrance Avenue (Abhigyan Chowk -> Main Gate -> BPUT Park -> Central Core)
  { col: 42, row: 18, w: 55, h: 3, orientation: 'h' },

  // Northwest Loop Road up & around CUPGS
  { col: 42, row: 10, w: 2, h: 9, orientation: 'v' },
  { col: 19, row: 9, w: 25, h: 2, orientation: 'h' },
  { col: 19, row: 10, w: 2, h: 13, orientation: 'v' },
  { col: 19, row: 21, w: 21, h: 2, orientation: 'h' },

  // Central North-South Spine Road (between Auditorium/Exam & Admin/Canteen)
  { col: 38, row: 18, w: 3, h: 35, orientation: 'v' },

  // Central East-West Cross Road (south of Admin & Auditorium, north of Exam & Hackathon)
  { col: 26, row: 29, w: 38, h: 3, orientation: 'h' },

  // Eastern Spur Road (Main Road -> VC Residence -> Guest House -> Faculty Quarters)
  { col: 62, row: 20, w: 3, h: 33, orientation: 'v' },

  // Southern Campus Loop Road (connecting Eastern Spur past Faculty Quarters to Canteen & Spine)
  { col: 38, row: 51, w: 27, h: 2, orientation: 'h' },

  // Hostel Approach Road (Central Spine west to Ganga Hall front plaza)
  { col: 23, row: 33, w: 16, h: 3, orientation: 'h' },

  // Hostel Perimeter Road (wraps north, west, and south around Ganga & Himalaya Halls
  // allowing Rocky to reach Himalaya Hall directly behind Ganga Hall)
  { col: 2, row: 25, w: 26, h: 2, orientation: 'h' },
  { col: 2, row: 25, w: 2, h: 21, orientation: 'v' },
  { col: 2, row: 44, w: 26, h: 2, orientation: 'h' },
  { col: 26, row: 25, w: 2, h: 21, orientation: 'v' },
];

/**
 * Paved Concrete Plazas / Courtyards in front of major landmarks.
 */
export const BPUT_PLAZAS = [
  // CUPGS Front Entrance Plaza
  { col: 24, row: 20, w: 11, h: 2 },
  // BPUT Park Internal Stone Walkways & Central Fountain Pad
  { col: 53, row: 11, w: 2, h: 7 },
  { col: 49, row: 13, w: 10, h: 2 },
  // Administrative Building Forecourt
  { col: 45, row: 28, w: 7, h: 1 },
  // Netaji Subhash Auditorium Entrance Steps
  { col: 30, row: 28, w: 5, h: 1 },
  // BPUT Canteen Outdoor Seating Courtyard
  { col: 42, row: 47, w: 9, h: 3 },
  // Ganga Hall East Forecourt
  { col: 22, row: 32, w: 2, h: 5 },
  // Himalaya Hall West Forecourt (Boys' Hostel entrance)
  { col: 3, row: 33, w: 2, h: 5 },
];

/**
 * Manicured Park Lawn Zones (rendered over base grass).
 */
export const BPUT_PARK_ZONES = [
  { col: 47, row: 10, w: 14, h: 8 }, // BPUT Park
  { col: 66, row: 23, w: 11, h: 9 }, // VC Residence Lawn
];

/**
 * All historical BPUT campus buildings.
 * Each building specifies its tile rectangle, architectural style, entrance tile, and metadata.
 */
export const BPUT_BUILDINGS = [
  {
    id: 'cupgs',
    name: 'CUPGS',
    fullName: 'CUPGS (Centre for UG & PG Studies)',
    col: 23,
    row: 12,
    w: 13,
    h: 8,
    roofKey: 'bput_roof_cupgs',
    facadeKey: 'bput_facade_cupgs',
    entrances: [{ col: 29, row: 19 }],
    labelOffsetY: 3,
    minimapColor: 0x3b8c52,
  },
  {
    id: 'admin_building',
    name: 'Administrative Building',
    fullName: 'BPUT Administrative Building',
    col: 42,
    row: 21,
    w: 14,
    h: 7,
    roofKey: 'bput_roof_admin',
    facadeKey: 'bput_facade_admin',
    entrances: [{ col: 48, row: 27 }, { col: 49, row: 27 }],
    labelOffsetY: 2.5,
    minimapColor: 0x5c7a99,
  },
  {
    id: 'auditorium',
    name: 'Netaji Subhash Auditorium',
    fullName: 'Netaji Subhash Auditorium',
    col: 28,
    row: 23,
    w: 9,
    h: 5,
    roofKey: 'bput_roof_auditorium',
    facadeKey: 'bput_facade_admin',
    entrances: [{ col: 32, row: 27 }],
    labelOffsetY: 2,
    minimapColor: 0x4d6b99,
  },
  {
    id: 'exam_block',
    name: 'Examination Block',
    fullName: 'BPUT Examination Block',
    col: 42,
    row: 33,
    w: 7,
    h: 6,
    roofKey: 'bput_roof_academic',
    facadeKey: 'bput_facade_academic',
    entrances: [{ col: 45, row: 38 }],
    labelOffsetY: 2.5,
    minimapColor: 0x8f8a4b,
  },
  {
    id: 'hackathon_venue',
    name: 'Hackathon Venue',
    fullName: 'BPUT Hackathon Venue',
    col: 51,
    row: 33,
    w: 8,
    h: 6,
    roofKey: 'bput_roof_academic',
    facadeKey: 'bput_facade_academic',
    entrances: [{ col: 54, row: 38 }],
    labelOffsetY: 2.5,
    minimapColor: 0xb5483c,
  },
  {
    id: 'canteen',
    name: 'BPUT Canteen',
    fullName: 'BPUT Campus Canteen',
    col: 42,
    row: 42,
    w: 9,
    h: 5,
    roofKey: 'bput_roof_canteen',
    facadeKey: 'bput_facade_canteen',
    entrances: [{ col: 46, row: 46 }],
    labelOffsetY: 2,
    minimapColor: 0xc27a44,
  },
  {
    id: 'vc_office',
    name: 'VC Residence Office',
    fullName: 'Residential Office of Vice Chancellor',
    col: 67,
    row: 24,
    w: 9,
    h: 6,
    roofKey: 'bput_roof_admin',
    facadeKey: 'bput_facade_admin',
    entrances: [{ col: 67, row: 29 }],
    labelOffsetY: 2.5,
    minimapColor: 0x4ca3b8,
  },
  {
    id: 'guest_house',
    name: 'Guest House',
    fullName: 'BPUT Guest House',
    col: 67,
    row: 33,
    w: 9,
    h: 6,
    roofKey: 'bput_roof_quarters',
    facadeKey: 'bput_facade_quarters',
    entrances: [{ col: 67, row: 38 }],
    labelOffsetY: 2.5,
    minimapColor: 0x7e669e,
  },
  {
    id: 'faculty_quarters_a',
    name: 'Faculty Quarters A',
    fullName: 'New Faculty Quarters Block A',
    col: 53,
    row: 41,
    w: 7,
    h: 4,
    roofKey: 'bput_roof_quarters',
    facadeKey: 'bput_facade_quarters',
    entrances: [{ col: 56, row: 44 }],
    labelOffsetY: 1.5,
    minimapColor: 0x846ba3,
  },
  {
    id: 'faculty_quarters_b',
    name: 'Faculty Quarters B',
    fullName: 'New Faculty Quarters Block B',
    col: 53,
    row: 46,
    w: 7,
    h: 4,
    roofKey: 'bput_roof_quarters',
    facadeKey: 'bput_facade_quarters',
    entrances: [{ col: 56, row: 49 }],
    labelOffsetY: 1.5,
    minimapColor: 0x846ba3,
  },
  // --- CONNECTED HOSTEL COMPLEX (ONLY TWO HALLS OF RESIDENCE IN THIS ERA) ---
  {
    id: 'ganga_hall',
    name: 'Ganga Hall',
    fullName: 'Ganga Hall of Residence (Girls Hostel)',
    col: 15,
    row: 28,
    w: 7,
    h: 14,
    roofKey: 'bput_roof_hostel',
    facadeKey: 'bput_facade_hostel',
    entrances: [{ col: 21, row: 34 }],
    labelOffsetY: 6.5,
    minimapColor: 0x4a7ab5,
  },
  {
    id: 'hostel_connector',
    name: '',
    fullName: 'Sealed Hostel Connecting Wing',
    col: 12,
    row: 33,
    w: 3,
    h: 5,
    roofKey: 'bput_roof_hostel',
    facadeKey: 'bput_facade_hostel',
    entrances: [],
    isLockedConnector: true,
    lockedDoorTiles: [
      { col: 13, row: 33 },
      { col: 13, row: 37 },
    ],
    minimapColor: 0x6b5842,
  },
  {
    id: 'himalaya_hall',
    name: 'Himalaya Hall',
    fullName: 'Himalaya Hall of Residence (Boys Hostel)',
    col: 5,
    row: 28,
    w: 7,
    h: 14,
    roofKey: 'bput_roof_hostel',
    facadeKey: 'bput_facade_hostel',
    entrances: [{ col: 5, row: 34 }],
    labelOffsetY: 6.5,
    minimapColor: 0x488578,
  },
];

/**
 * Special structural landmarks (Gate Pillars, Roundabout, Park Fountain).
 */
export const BPUT_LANDMARK_PROPS = [
  // BPUT Main Gate Pillars framing the main east-west road at col 87
  { type: 'gate_pillar', col: 87, row: 16 },
  { type: 'gate_pillar', col: 87, row: 21 },

  // Abhigyan Chowk Roundabout Centerpiece
  { type: 'chowk', col: 98, row: 18 },

  // BPUT Park Fountain
  { type: 'fountain', col: 53, row: 13 },

  // BPUT Park Benches
  { type: 'bench', col: 49, row: 11 },
  { type: 'bench', col: 57, row: 11 },
  { type: 'bench', col: 49, row: 16 },
  { type: 'bench', col: 57, row: 16 },

  // CUPGS Entrance Benches & Bulletin Board
  { type: 'bench', col: 25, row: 20 },
  { type: 'bench', col: 33, row: 20 },
  { type: 'bulletin', col: 26, row: 19 },

  // Canteen Outdoor Picnic Tables
  { type: 'canteen_table', col: 43, row: 48 },
  { type: 'canteen_table', col: 47, row: 48 },

  // Himalaya Hall (Boys Hostel) Courtyard Bench
  { type: 'bench', col: 3, row: 31 },
  { type: 'bench', col: 3, row: 38 },

  // Flowerbeds around Park, CUPGS, and Admin
  { type: 'flowerbed', col: 48, row: 14 },
  { type: 'flowerbed', col: 59, row: 14 },
  { type: 'flowerbed', col: 43, row: 28 },
  { type: 'flowerbed', col: 54, row: 28 },
  { type: 'flowerbed', col: 24, row: 19 },
  { type: 'flowerbed', col: 35, row: 19 },

  // Signposts at key junctions
  { type: 'signpost', col: 85, row: 17 }, // Main Gate Welcome Sign
  { type: 'signpost', col: 95, row: 17 }, // Abhigyan Chowk Marker
  { type: 'signpost', col: 23, row: 31 }, // Ganga Hall Notice Sign
  { type: 'signpost', col: 4, row: 32 },  // Himalaya Hall Notice Sign
  { type: 'signpost', col: 41, row: 28 }, // Central Campus Directory
];

/**
 * Trees lining the avenue, park, hostels, and open southern grounds.
 */
export const BPUT_TREES = [
  // Main Entrance Avenue Tree Line (North & South sides)
  { col: 65, row: 15 }, { col: 70, row: 15 }, { col: 75, row: 15 }, { col: 80, row: 15 },
  { col: 68, row: 21 }, { col: 74, row: 21 }, { col: 80, row: 21 }, { col: 84, row: 22 },

  // BPUT Park Shade Trees
  { col: 47, row: 9 }, { col: 51, row: 9 }, { col: 56, row: 9 }, { col: 60, row: 9 },

  // Around CUPGS
  { col: 20, row: 11 }, { col: 36, row: 11 }, { col: 16, row: 15 }, { col: 16, row: 20 },

  // Around VC Residence & Guest House
  { col: 78, row: 25 }, { col: 78, row: 34 }, { col: 75, row: 41 },

  // Around Hostels (Ganga & Himalaya)
  { col: 8, row: 22 }, { col: 15, row: 22 }, { col: 21, row: 22 },
  { col: 6, row: 46 }, { col: 14, row: 46 }, { col: 21, row: 46 },

  // Open Southern Campus Grounds (Historically open green area — no other hostels)
  { col: 29, row: 39 }, { col: 34, row: 42 }, { col: 28, row: 47 },
  { col: 33, row: 53 }, { col: 45, row: 55 }, { col: 58, row: 55 },
  { col: 70, row: 50 }, { col: 82, row: 35 }, { col: 88, row: 42 },
];

/**
 * Lamp Posts along primary avenues and plazas.
 */
export const BPUT_LAMP_POSTS = [
  { col: 85, row: 21 }, { col: 77, row: 17 }, { col: 69, row: 17 }, { col: 61, row: 17 },
  { col: 45, row: 17 }, { col: 37, row: 21 }, { col: 37, row: 32 }, { col: 37, row: 44 },
  { col: 61, row: 28 }, { col: 61, row: 39 }, { col: 25, row: 32 }, { col: 4, row: 36 },
];

/**
 * Zone definitions for HUD location display.
 * Checked in order; first matching bounding box wins.
 */
export const BPUT_ZONES = [
  { name: 'Abhigyan Chowk', col: 93, row: 14, w: 11, h: 12 },
  { name: 'BPUT Main Gate', col: 83, row: 15, w: 10, h: 9 },
  { name: 'CUPGS Campus', col: 20, row: 10, w: 18, h: 13 },
  { name: 'BPUT Park', col: 46, row: 9, w: 16, h: 9 },
  { name: 'Administrative Building', col: 41, row: 20, w: 17, h: 10 },
  { name: 'Netaji Subhash Auditorium', col: 27, row: 22, w: 12, h: 8 },
  { name: 'Examination Block', col: 41, row: 32, w: 9, h: 9 },
  { name: 'Hackathon Venue', col: 50, row: 32, w: 11, h: 9 },
  { name: 'BPUT Canteen', col: 41, row: 41, w: 11, h: 10 },
  { name: 'Residential Office of Vice Chancellor', col: 65, row: 22, w: 14, h: 10 },
  { name: 'BPUT Guest House', col: 65, row: 32, w: 14, h: 9 },
  { name: 'New Faculty Quarters', col: 52, row: 40, w: 10, h: 11 },
  { name: 'Ganga Hall of Residence', col: 14, row: 26, w: 12, h: 18 },
  { name: 'Himalaya Hall of Residence', col: 2, row: 26, w: 12, h: 18 },
  { name: 'BPUT Main Entrance Road', col: 42, row: 16, w: 42, h: 7 },
];

/**
 * Interactive campus landmarks, entrances, signs, and hostel boundary rules.
 * Positioned in tile units (converted to world px inside BPUTCampusMap).
 */
export const BPUT_INTERACTABLES = [
  {
    id: 'cupgs_entrance',
    col: 29.5,
    row: 20,
    radius: 44,
    title: 'CUPGS Main Entrance',
    prompt: 'Enter CUPGS',
    transition: {
      targetScene: 'CupgsInteriorScene',
      returnX: 29.5 * 32,
      returnY: 20.5 * 32,
      returnDirection: 'down',
    },
  },
  {
    id: 'cupgs_bulletin',
    col: 26.5,
    row: 19.5,
    radius: 42,
    title: 'CUPGS Notice Board',
    prompt: 'Read Notices',
    dialogue: [
      'CUPGS Academic Notice Board: Class schedules, lab timings, and department circulars are pinned neatly here.',
    ],
  },
  {
    id: 'main_gate',
    col: 86,
    row: 18.5,
    radius: 56,
    title: 'BPUT Main Gate',
    prompt: 'Main Gate',
    getDialogue: (story) => {
      const isCh3Plus =
        story &&
        (story.hasFlag('chapter_3_completed') ||
          story.hasFlag('chapter_4_completed') ||
          story.hasMemory('mem_6_hanuman_vatika') ||
          story.hasMemory('mem_7_plutone_mall') ||
          (story.getChapter ? story.getChapter().number >= 4 : false));

      if (isCh3Plus) {
        const canVisitMall =
          story.hasFlag('chapter_4_completed') ||
          story.hasMemory('mem_6_hanuman_vatika') ||
          story.hasMemory('mem_7_plutone_mall') ||
          (story.getChapter ? story.getChapter().number >= 5 : false);
        const hasMem7 = story.hasMemory('mem_7_plutone_mall');
        return [
          {
            text: canVisitMall
              ? 'Biju Patnaik University of Technology, Rourkela — Main Entrance Gate. From here, you can travel into Rourkela toward Hanuman Vatika or Plutone Mall.'
              : 'Biju Patnaik University of Technology, Rourkela — Main Entrance Gate. From here, the road leads out into Rourkela toward Hanuman Vatika.',
            choices: [
              {
                label: 'Travel to Hanuman Vatika with Anya',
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
                        ? 'Travel to Plutone Mall with Anya again'
                        : 'Travel to Plutone Mall with Anya (Date: Moana 2 & Food Court)',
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
                label: 'Stay on BPUT Campus',
                next: ['You stay on the tree-lined campus avenue for now.'],
              },
            ],
          },
        ];
      }

      return [
        'Biju Patnaik University of Technology, Rourkela — Main Entrance Gate.',
        'The straight tree-lined avenue stretches west into the academic and residential blocks.',
      ];
    },
  },
  {
    id: 'abhigyan_chowk',
    col: 96,
    row: 18.5,
    radius: 58,
    title: 'Abhigyan Chowk',
    prompt: 'Inspect Chowk',
    dialogue: [
      'Abhigyan Chowk — The main junction on the outer road connecting Chhend Colony to BPUT Main Gate.',
    ],
  },
  {
    id: 'bput_park_fountain',
    col: 54,
    row: 14,
    radius: 54,
    title: 'BPUT Park',
    prompt: 'Inspect Park',
    dialogue: [
      'BPUT Park — Shaded benches, trimmed green lawns, and a calm stone fountain right along the main campus avenue.',
    ],
  },
  {
    id: 'admin_entrance',
    col: 49,
    row: 28,
    radius: 46,
    title: 'Administrative Building',
    prompt: 'Inspect Admin Block',
    dialogue: [
      'BPUT Administrative Building — Central university offices, student records, and administration.',
    ],
  },
  {
    id: 'auditorium_entrance',
    col: 32.5,
    row: 28,
    radius: 46,
    title: 'Netaji Subhash Auditorium',
    prompt: 'Inspect Auditorium',
    dialogue: [
      'Netaji Subhash Auditorium — BPUT\'s main auditorium for university seminars, convocations, and campus gatherings.',
    ],
  },
  {
    id: 'exam_block_entrance',
    col: 45.5,
    row: 39,
    radius: 44,
    title: 'Examination Block',
    prompt: 'Inspect Exam Block',
    dialogue: [
      'BPUT Examination Block — Houses university examination cell offices and evaluation halls.',
    ],
  },
  {
    id: 'hackathon_venue_entrance',
    col: 54.5,
    row: 39,
    radius: 44,
    title: 'Hackathon Venue',
    prompt: 'Inspect Venue',
    dialogue: [
      'Hackathon Venue — Located beside the Examination Block for technical workshops and coding events.',
    ],
  },
  {
    id: 'canteen_entrance',
    col: 46.5,
    row: 47,
    radius: 48,
    title: 'BPUT Canteen',
    prompt: 'Enter BPUT Canteen',
    transition: {
      targetScene: 'CanteenInteriorScene',
      returnX: 46.5 * 32,
      returnY: 47.6 * 32,
      returnDirection: 'down',
    },
  },
  {
    id: 'vc_office_entrance',
    col: 66.5,
    row: 29,
    radius: 46,
    title: 'Residential Office of Vice Chancellor',
    prompt: 'Inspect VC Office',
    dialogue: [
      'Residential Office of the Vice Chancellor, bordered by quiet manicured lawns along the eastern campus road.',
    ],
  },
  {
    id: 'guest_house_entrance',
    col: 66.5,
    row: 38,
    radius: 46,
    title: 'BPUT Guest House',
    prompt: 'Inspect Guest House',
    dialogue: [
      'BPUT Guest House — Accommodation wing for visiting faculty and university guests.',
    ],
  },
  {
    id: 'faculty_quarters_sign',
    col: 56.5,
    row: 45,
    radius: 44,
    title: 'New Faculty Quarters',
    prompt: 'Inspect Quarters',
    dialogue: [
      'New Faculty Quarters (Block A & Block B) — Residential blocks along the southeastern campus loop.',
    ],
  },
  // --- HOSTEL COMPLEX INTERACTABLES & HISTORICAL ACCESS RULES ---
  {
    id: 'ganga_hall_entrance',
    col: 22.5,
    row: 34.5,
    radius: 48,
    title: 'Ganga Hall of Residence',
    prompt: 'Inspect Ganga Hall',
    dialogue: [
      'Ganga Hall of Residence (Girls\' Hostel).',
      'Entry is restricted to female residents only. Rocky cannot enter Ganga Hall.',
    ],
  },
  {
    id: 'hostel_connecting_door_north',
    col: 13.5,
    row: 32.5,
    radius: 46,
    title: 'Sealed Connecting Doors',
    prompt: 'Check Doors',
    dialogue: [
      'Ganga Hall and Himalaya Hall are physically joined through this central building wing.',
      'The heavy connecting doors are permanently closed and locked. Neither gender can cross into the other hostel.',
    ],
  },
  {
    id: 'hostel_connecting_door_south',
    col: 13.5,
    row: 38.5,
    radius: 46,
    title: 'Sealed Connecting Doors',
    prompt: 'Check Doors',
    dialogue: [
      'Permanently closed connecting doors linking Ganga Hall (Girls\' Hostel) and Himalaya Hall (Boys\' Hostel).',
      'Passage between the two wings is strictly sealed.',
    ],
  },
  {
    id: 'himalaya_hall_entrance',
    col: 4.5,
    row: 34.5,
    radius: 48,
    title: 'Himalaya Hall of Residence',
    prompt: 'Enter Himalaya Hall',
    transition: {
      targetScene: 'HimalayaInteriorScene',
      returnX: 4.2 * 32,
      returnY: 34.5 * 32,
      returnDirection: 'left',
    },
  },
  {
    id: 'campus_directory',
    col: 41.5,
    row: 28.5,
    radius: 42,
    title: 'BPUT Campus Directory',
    prompt: 'Read Map Sign',
    dialogue: [
      'NORTHWEST: CUPGS & Netaji Subhash Auditorium | NORTH: BPUT Park',
      'EAST: Administrative Building, VC Residence, Guest House, Main Gate & Abhigyan Chowk',
      'SOUTH: Examination Block, Hackathon Venue, BPUT Canteen & Faculty Quarters',
      'WEST: Ganga Hall (Girls\' Hostel) & Himalaya Hall (Boys\' Hostel, directly behind Ganga Hall)',
    ],
  },
];
