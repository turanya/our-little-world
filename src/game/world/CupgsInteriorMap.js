/**
 * CupgsInteriorMap.js
 * Modular walkable interior map for CUPGS (Centre for UG & PG Studies).
 * Includes:
 * - Main entrance lobby & corridor with exit doorway back to BPUT Campus
 * - Two walkable classrooms (Lecture Room A & Seminar Room B) with open classroom entrances
 * - Staircase ascending to upper floors
 * - Notice boards, desks, blackboards, podiums, bookshelves, water cooler
 * - Reusable NPC interaction anchor points for future story chapters
 */

export const CUPGS_INT_CONFIG = {
  cols: 30,
  rows: 18,
  tileSize: 32,
};

export const CUPGS_INT_WIDTH = CUPGS_INT_CONFIG.cols * CUPGS_INT_CONFIG.tileSize;   // 960 px
export const CUPGS_INT_HEIGHT = CUPGS_INT_CONFIG.rows * CUPGS_INT_CONFIG.tileSize; // 576 px

export const CUPGS_NPC_POINTS = {
  corridorNoticeSpot: { col: 11, row: 12 },
  classroomAFront: { col: 6, row: 5 },
  classroomBDesk: { col: 21, row: 6 },
};

export default class CupgsInteriorMap {
  constructor(scene, returnData = null) {
    this.scene = scene;
    this.width = CUPGS_INT_WIDTH;
    this.height = CUPGS_INT_HEIGHT;
    this.cols = CUPGS_INT_CONFIG.cols;
    this.rows = CUPGS_INT_CONFIG.rows;

    this.returnData = returnData || {
      spawnX: 29.5 * 32,
      spawnY: 20.5 * 32,
      direction: 'down',
    };

    this.groundLayer = scene?.add?.container(0, 0)?.setDepth(0) || null;
    this.wallLayer = scene?.add?.container(0, 0)?.setDepth(10) || null;
    this.furnitureLayer = scene?.add?.container(0, 0)?.setDepth(20) || null;
    this.obstaclesGroup = scene?.physics?.add?.staticGroup() || null;
    this.interactables = [];

    this.initInteractables();
  }

  /**
   * Spawn position right inside CUPGS main entrance facing north into the corridor.
   */
  getSpawnPoint() {
    const ts = CUPGS_INT_CONFIG.tileSize;
    return {
      x: 15 * ts,
      y: 14 * ts,
      direction: 'up',
    };
  }

  /**
   * Window sunbeam rectangles for AtmosphereSystem.
   */
  getWindowSunbeams() {
    const ts = CUPGS_INT_CONFIG.tileSize;
    return [
      { x: 4 * ts, y: 2 * ts, width: 32, height: 74 },
      { x: 10 * ts, y: 2 * ts, width: 32, height: 74 },
      { x: 18 * ts, y: 2 * ts, width: 32, height: 74 },
      { x: 24 * ts, y: 2 * ts, width: 32, height: 74 },
    ];
  }

  build() {
    this.buildFloors();
    this.buildWallsAndDoorways();
    this.buildFurnitureAndStairs();
  }

  buildFloors() {
    if (!this.scene?.add || !this.groundLayer) return;
    const ts = CUPGS_INT_CONFIG.tileSize;

    // Classroom A (West: cols 1..13, rows 2..9) — warm wood floor
    const classAFloor = this.scene.add
      .tileSprite(1 * ts, 2 * ts, 13 * ts, 8 * ts, 'tile_wood')
      .setOrigin(0, 0);

    // Classroom B (East: cols 15..28, rows 2..9) — warm wood floor
    const classBFloor = this.scene.add
      .tileSprite(15 * ts, 2 * ts, 14 * ts, 8 * ts, 'tile_wood')
      .setOrigin(0, 0);

    // Main Academic Corridor & Entrance Lobby (cols 1..28, rows 10..16)
    const corridorFloor = this.scene.add
      .tileSprite(1 * ts, 10 * ts, 28 * ts, 7 * ts, 'tile_corridor')
      .setOrigin(0, 0);

    // Exit Doormats at Main Entrance Doorway (cols 14..15, row 15)
    const matL = this.scene.add.image(14 * ts, 15 * ts, 'int_doormat').setOrigin(0, 0);
    const matR = this.scene.add.image(15 * ts, 15 * ts, 'int_doormat').setOrigin(0, 0);

    this.groundLayer.add([classAFloor, classBFloor, corridorFloor, matL, matR]);
  }

  buildWallsAndDoorways() {
    if (!this.scene?.add || !this.wallLayer) return;
    const { cols, rows, tileSize: ts } = CUPGS_INT_CONFIG;

    // 1. North Exterior Wall (rows 0..1) with sunlit windows
    for (let c = 0; c < cols; c++) {
      this.scene.add.image(c * ts, 0, 'tile_wall_top').setOrigin(0, 0).setDepth(2);
      const isWindow = c === 4 || c === 10 || c === 18 || c === 24;
      this.scene.add
        .image(c * ts, ts, isWindow ? 'tile_window' : 'tile_wall_interior')
        .setOrigin(0, 0)
        .setDepth(3);
    }
    this.addObstacle(0, 0, CUPGS_INT_WIDTH, 2 * ts);

    // 2. West & East Perimeter Walls (cols 0 and cols - 1)
    for (let r = 1; r < rows; r++) {
      this.scene.add.image(0, r * ts, 'tile_wall_top').setOrigin(0, 0).setDepth(r * ts);
      this.scene.add.image((cols - 1) * ts, r * ts, 'tile_wall_top').setOrigin(0, 0).setDepth(r * ts);
    }
    this.addObstacle(0, 0, ts, CUPGS_INT_HEIGHT);
    this.addObstacle((cols - 1) * ts, 0, ts, CUPGS_INT_HEIGHT);

    // 3. South Wall (row 16..17) with Main Entrance/Exit Doorway opening at cols 14..15
    for (let c = 1; c < cols - 1; c++) {
      if (c === 14 || c === 15) {
        // Subtle exit label on threshold
        continue;
      }
      this.scene.add.image(c * ts, 16 * ts, 'tile_wall_interior').setOrigin(0, 0).setDepth(16 * ts + 20);
      this.scene.add.image(c * ts, 17 * ts, 'tile_wall_top').setOrigin(0, 0).setDepth(17 * ts + 20);
      this.addObstacle(c * ts, 16 * ts + 6, ts, 2 * ts - 6);
    }
    // Exit doorway solid stop at bottom edge (prevents walking off-map)
    this.addObstacle(14 * ts, 16 * ts + 24, 2 * ts, ts);

    this.scene.add
      .text(15 * ts, 16 * ts + 14, 'EXIT TO CAMPUS', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '9px',
        color: '#fdf6e2',
        fontStyle: 'bold',
        backgroundColor: '#1a162bd9',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(17 * ts + 40);

    // 4. Center Partition Wall between Classroom A & Classroom B (col 14, rows 2..9)
    for (let r = 2; r <= 9; r++) {
      this.scene.add.image(14 * ts, r * ts, 'tile_wall_interior').setOrigin(0, 0).setDepth(r * ts + 10);
    }
    this.addObstacle(14 * ts, 2 * ts, ts, 8 * ts);

    // 5. Corridor-to-Classroom Wall (row 10) with WIDE Classroom Entrances:
    //    - Classroom A Entrance at cols 7..8
    //    - Classroom B Entrance at cols 20..21
    for (let c = 1; c < cols - 1; c++) {
      if (c === 7 || c === 8 || c === 20 || c === 21) continue;
      const x = c * ts;
      const y = 10 * ts;
      this.scene.add.image(x, y, 'tile_wall_interior').setOrigin(0, 0).setDepth(y + 10);
      this.addObstacle(x, y + 6, ts, ts - 6);
    }

    // Room Signage above Classroom Entrances
    const addRoomSign = (col, row, label) => {
      this.scene.add
        .text(col * ts, row * ts + 6, label, {
          fontFamily: '"Courier New", Courier, monospace',
          fontSize: '9px',
          color: '#fdf6e2',
          fontStyle: 'bold',
          backgroundColor: '#243c5ae6',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(row * ts + 40);
    };
    addRoomSign(8, 10, 'CLASSROOM A');
    addRoomSign(21, 10, 'CLASSROOM B');
  }

  buildFurnitureAndStairs() {
    if (!this.scene?.add) return;
    const ts = CUPGS_INT_CONFIG.tileSize;

    // --- CLASSROOM A (West Wing: Lecture Classroom) ---
    // Blackboard on north wall
    this.scene.add.image(6 * ts, 2 * ts + 2, 'prop_blackboard').setOrigin(0, 0).setDepth(2 * ts + 18);
    this.addObstacle(6 * ts, 2 * ts + 2, 64, 26);

    // Teacher's Podium
    this.scene.add.image(9 * ts, 3 * ts, 'int_podium').setOrigin(0, 0).setDepth(3 * ts + 24);
    this.addObstacle(9 * ts + 4, 3 * ts + 10, 24, 18);

    // Student Desks (2 rows x 3 columns)
    const classADesks = [
      { c: 3, r: 5 }, { c: 7, r: 5 }, { c: 11, r: 5 },
      { c: 3, r: 7 }, { c: 7, r: 7 }, { c: 11, r: 7 },
    ];
    classADesks.forEach(({ c, r }) => {
      this.scene.add.image(c * ts, r * ts, 'prop_desk').setOrigin(0, 0).setDepth(r * ts + 24);
      this.addObstacle(c * ts + 4, r * ts + 12, 24, 18);
    });

    // Bookshelf against west wall
    this.scene.add.image(1 * ts + 2, 4 * ts, 'prop_bookshelf').setOrigin(0, 0).setDepth(4 * ts + 40);
    this.addObstacle(1 * ts + 2, 4 * ts + 16, 28, 30);

    // --- CLASSROOM B (East Wing: Seminar / Study Classroom) ---
    // Whiteboard on north wall
    this.scene.add.image(20 * ts, 2 * ts + 2, 'int_whiteboard').setOrigin(0, 0).setDepth(2 * ts + 18);
    this.addObstacle(20 * ts, 2 * ts + 2, 64, 26);

    // Teacher's Podium
    this.scene.add.image(18 * ts, 3 * ts, 'int_podium').setOrigin(0, 0).setDepth(3 * ts + 24);
    this.addObstacle(18 * ts + 4, 3 * ts + 10, 24, 18);

    // Seminar Desks
    const classBDesks = [
      { c: 17, r: 5 }, { c: 21, r: 5 }, { c: 25, r: 5 },
      { c: 17, r: 7 }, { c: 21, r: 7 }, { c: 25, r: 7 },
    ];
    classBDesks.forEach(({ c, r }) => {
      this.scene.add.image(c * ts, r * ts, 'prop_desk').setOrigin(0, 0).setDepth(r * ts + 24);
      this.addObstacle(c * ts + 4, r * ts + 12, 24, 18);
    });

    // Bookshelf against east wall
    this.scene.add.image(27 * ts + 2, 4 * ts, 'prop_bookshelf').setOrigin(0, 0).setDepth(4 * ts + 40);
    this.addObstacle(27 * ts + 2, 4 * ts + 16, 28, 30);

    // --- MAIN CORRIDOR ---
    // College Notice Boards along corridor north wall
    this.scene.add.image(11 * ts, 10 * ts + 12, 'prop_bulletin').setOrigin(0, 0).setDepth(10 * ts + 32);
    this.addObstacle(11 * ts + 4, 10 * ts + 20, 24, 16);

    this.scene.add.image(17 * ts, 10 * ts + 12, 'prop_bulletin').setOrigin(0, 0).setDepth(10 * ts + 32);
    this.addObstacle(17 * ts + 4, 10 * ts + 20, 24, 16);

    // Corridor Waiting Benches
    this.scene.add.image(3 * ts, 14 * ts + 8, 'prop_bench').setOrigin(0, 0).setDepth(14 * ts + 28);
    this.addObstacle(3 * ts + 4, 14 * ts + 20, 40, 14);

    this.scene.add.image(20 * ts, 14 * ts + 8, 'prop_bench').setOrigin(0, 0).setDepth(14 * ts + 28);
    this.addObstacle(20 * ts + 4, 14 * ts + 20, 40, 14);

    // Drinking Water Cooler in west corridor corner
    this.scene.add.image(1 * ts + 4, 11 * ts, 'int_water_cooler').setOrigin(0, 0).setDepth(11 * ts + 34);
    this.addObstacle(1 * ts + 8, 11 * ts + 16, 22, 20);

    // Staircase Wing (East end of corridor: cols 26..27, rows 11..13)
    for (let r = 11; r <= 13; r++) {
      this.scene.add.image(26 * ts, r * ts, 'int_stairs').setOrigin(0, 0).setDepth(r * ts + 8);
      this.scene.add.image(27 * ts, r * ts, 'int_stairs').setOrigin(0, 0).setDepth(r * ts + 8);
    }
    this.scene.add
      .text(27 * ts, 11 * ts - 4, 'STAIRS UP', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '8.5px',
        color: '#fdf6e2',
        fontStyle: 'bold',
        backgroundColor: '#1a162bd9',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(14 * ts);
    // Solid barrier on upper steps (upper floors reserved for future milestones)
    this.addObstacle(26 * ts, 11 * ts, 2 * ts, 2 * ts + 12);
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
    const ts = CUPGS_INT_CONFIG.tileSize;

    this.interactables = [
      {
        id: 'cupgs_exit',
        x: 15 * ts,
        y: 15.5 * ts,
        radius: 44,
        title: 'CUPGS Main Exit',
        prompt: 'Exit to BPUT Campus',
        transition: {
          targetScene: 'CollegeScene',
          spawnX: this.returnData.spawnX,
          spawnY: this.returnData.spawnY,
          direction: this.returnData.direction || 'down',
        },
      },
      {
        id: 'cupgs_notice_west',
        x: 11.5 * ts,
        y: 11.5 * ts,
        radius: 40,
        title: 'CUPGS Academic Notice Board',
        prompt: 'Read Notice Board',
        dialogue: [
          'CUPGS Timetable & Circulars: Weekly lecture schedules, lab batches, and semester announcements are posted here.',
        ],
      },
      {
        id: 'cupgs_notice_east',
        x: 17.5 * ts,
        y: 11.5 * ts,
        radius: 40,
        title: 'Department Notice Board',
        prompt: 'Check Circulars',
        dialogue: [
          'Department Notice Board: Project guidelines, library hours, and seminar room allocations.',
        ],
      },
      {
        id: 'cupgs_stairs',
        x: 26.5 * ts,
        y: 13.5 * ts,
        radius: 46,
        title: 'CUPGS Staircase',
        prompt: 'Check Stairs',
        dialogue: [
          'Concrete stairs leading up to the upper-floor lecture halls and faculty rooms.',
          'The upper floors are quiet right now.',
        ],
      },
      {
        id: 'cupgs_class_a_board',
        x: 7 * ts,
        y: 3 * ts,
        radius: 46,
        title: 'Classroom A Blackboard',
        prompt: 'Inspect Blackboard',
        dialogue: [
          'A wide green slate blackboard with neat lecture notes and diagrams written in white chalk.',
        ],
      },
      {
        id: 'cupgs_class_a_desk',
        x: 7.5 * ts,
        y: 5.5 * ts,
        radius: 38,
        title: 'Lecture Desk',
        prompt: 'Inspect Desk',
        dialogue: [
          'Wooden classroom desks arranged in tidy rows facing the blackboard, catching warm afternoon light from the windows.',
        ],
      },
      {
        id: 'cupgs_class_b_board',
        x: 21 * ts,
        y: 3 * ts,
        radius: 46,
        title: 'Classroom B Whiteboard',
        prompt: 'Inspect Whiteboard',
        dialogue: [
          'A clean lecture whiteboard with dry-erase markers resting along the aluminum tray.',
        ],
      },
      {
        id: 'cupgs_water_cooler',
        x: 2 * ts,
        y: 12 * ts,
        radius: 40,
        title: 'Corridor Water Cooler',
        prompt: 'Inspect Water Cooler',
        dialogue: [
          'Chilled drinking water cooler stationed along the main CUPGS corridor.',
        ],
      },
    ];
  }

  getZoneAt(playerX, playerY) {
    const ts = CUPGS_INT_CONFIG.tileSize;
    const col = playerX / ts;
    const row = playerY / ts;

    if (row < 10) {
      return col < 14 ? 'CUPGS — Classroom A' : 'CUPGS — Classroom B';
    }
    if (col >= 24.5) {
      return 'CUPGS — Stairwell';
    }
    return 'CUPGS — Main Corridor';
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
