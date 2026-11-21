/**
 * CanteenInteriorMap.js
 * Modular walkable interior map for the BPUT Campus Canteen.
 * Includes:
 * - Warm checkered dining hall floor and sunlit windows
 * - Long serving counter with tea/chai urn station
 * - Glass food display cases (samosas, snacks, cold drinks)
 * - Wall-mounted menu board
 * - Indoor dining tables and chairs, water cooler, and notice board
 * - Exit doorway seamlessly returning Rocky outside the Canteen on BPUT Campus
 */

export const CANTEEN_INT_CONFIG = {
  cols: 22,
  rows: 16,
  tileSize: 32,
};

export const CANTEEN_INT_WIDTH = CANTEEN_INT_CONFIG.cols * CANTEEN_INT_CONFIG.tileSize;   // 704 px
export const CANTEEN_INT_HEIGHT = CANTEEN_INT_CONFIG.rows * CANTEEN_INT_CONFIG.tileSize; // 512 px

export const CANTEEN_NPC_POINTS = {
  counterServiceSpot: { col: 10.5, row: 3.2 },
  windowTableSeat: { col: 5.5, row: 8.5 },
};

export default class CanteenInteriorMap {
  constructor(scene, returnData = null) {
    this.scene = scene;
    this.width = CANTEEN_INT_WIDTH;
    this.height = CANTEEN_INT_HEIGHT;
    this.cols = CANTEEN_INT_CONFIG.cols;
    this.rows = CANTEEN_INT_CONFIG.rows;

    this.returnData = returnData || {
      spawnX: 46.5 * 32,
      spawnY: 47.5 * 32,
      direction: 'down',
    };

    this.groundLayer = scene?.add?.container(0, 0)?.setDepth(0) || null;
    this.wallLayer = scene?.add?.container(0, 0)?.setDepth(10) || null;
    this.furnitureLayer = scene?.add?.container(0, 0)?.setDepth(20) || null;
    this.obstaclesGroup = scene?.physics?.add?.staticGroup() || null;
    this.interactables = [];

    this.initInteractables();
  }

  getSpawnPoint() {
    const ts = CANTEEN_INT_CONFIG.tileSize;
    return {
      x: 11 * ts,
      y: 11.9 * ts,
      direction: 'up',
    };
  }

  getWindowSunbeams() {
    const ts = CANTEEN_INT_CONFIG.tileSize;
    return [
      { x: 4 * ts, y: 2 * ts, width: 32, height: 64 },
      { x: 17 * ts, y: 2 * ts, width: 32, height: 64 },
    ];
  }

  build() {
    this.buildFloors();
    this.buildWalls();
    this.buildCounterAndDiningArea();
  }

  buildFloors() {
    if (!this.scene?.add || !this.groundLayer) return;
    const ts = CANTEEN_INT_CONFIG.tileSize;

    // Warm checkered canteen dining floor
    const floor = this.scene.add
      .tileSprite(1 * ts, 2 * ts, 20 * ts, 13 * ts, 'int_canteen_floor')
      .setOrigin(0, 0);

    // Kitchen/behind-counter floor strip
    const serviceFloor = this.scene.add
      .tileSprite(1 * ts, 2 * ts, 20 * ts, 3 * ts, 'tile_corridor')
      .setOrigin(0, 0);

    // Exit Doormats at cols 10..11, row 13
    const matL = this.scene.add.image(10 * ts, 13 * ts, 'int_doormat').setOrigin(0, 0);
    const matR = this.scene.add.image(11 * ts, 13 * ts, 'int_doormat').setOrigin(0, 0);

    this.groundLayer.add([floor, serviceFloor, matL, matR]);
  }

  buildWalls() {
    if (!this.scene?.add || !this.wallLayer) return;
    const { cols, rows, tileSize: ts } = CANTEEN_INT_CONFIG;

    // North Wall with windows
    for (let c = 0; c < cols; c++) {
      this.scene.add.image(c * ts, 0, 'tile_wall_top').setOrigin(0, 0).setDepth(2);
      const isWindow = c === 4 || c === 17;
      this.scene.add
        .image(c * ts, ts, isWindow ? 'tile_window' : 'tile_wall_interior')
        .setOrigin(0, 0)
        .setDepth(3);
    }
    this.addObstacle(0, 0, CANTEEN_INT_WIDTH, 2 * ts);

    // West & East Perimeter Walls
    for (let r = 1; r < rows; r++) {
      this.scene.add.image(0, r * ts, 'tile_wall_top').setOrigin(0, 0).setDepth(r * ts);
      this.scene.add.image((cols - 1) * ts, r * ts, 'tile_wall_top').setOrigin(0, 0).setDepth(r * ts);
    }
    this.addObstacle(0, 0, ts, CANTEEN_INT_HEIGHT);
    this.addObstacle((cols - 1) * ts, 0, ts, CANTEEN_INT_HEIGHT);

    // South Wall (rows 14..15) with Exit Doorway opening at cols 10..11
    for (let c = 1; c < cols - 1; c++) {
      if (c === 10 || c === 11) continue;
      this.scene.add.image(c * ts, 14 * ts, 'tile_wall_interior').setOrigin(0, 0).setDepth(14 * ts + 20);
      this.scene.add.image(c * ts, 15 * ts, 'tile_wall_top').setOrigin(0, 0).setDepth(15 * ts + 20);
      this.addObstacle(c * ts, 14 * ts + 6, ts, 2 * ts - 6);
    }
    this.addObstacle(10 * ts, 14 * ts + 22, 2 * ts, ts);

    this.scene.add
      .text(11 * ts, 14 * ts + 14, 'EXIT TO CAMPUS', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '9px',
        color: '#fdf6e2',
        fontStyle: 'bold',
        backgroundColor: '#1a162bd9',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(15 * ts + 40);
  }

  buildCounterAndDiningArea() {
    if (!this.scene?.add) return;
    const ts = CANTEEN_INT_CONFIG.tileSize;

    // --- SERVING AREA (North) ---
    // Wall-Mounted Menu Board centered behind counter
    this.scene.add.image(10 * ts, 1 * ts + 2, 'int_menu_board').setOrigin(0, 0).setDepth(1 * ts + 30);

    // Long Serving Counter (cols 4..17, row 4)
    for (let c = 4; c <= 17; c++) {
      // Skip tiles covered by food displays (cols 6..7 and 13..14) and chai urn (col 11)
      if (c === 6 || c === 7 || c === 11 || c === 13 || c === 14) continue;
      this.scene.add.image(c * ts, 4 * ts, 'int_canteen_counter').setOrigin(0, 0).setDepth(4 * ts + 24);
    }

    // Glass Food Display Cases (48x32 -> covers 1.5 tiles, paired cleanly with counter ends)
    this.scene.add.image(6 * ts, 4 * ts, 'int_canteen_counter').setOrigin(0, 0).setDepth(4 * ts + 22);
    this.scene.add.image(7 * ts, 4 * ts, 'int_canteen_counter').setOrigin(0, 0).setDepth(4 * ts + 22);
    this.scene.add.image(6 * ts + 8, 4 * ts, 'int_food_display').setOrigin(0, 0).setDepth(4 * ts + 26);

    this.scene.add.image(13 * ts, 4 * ts, 'int_canteen_counter').setOrigin(0, 0).setDepth(4 * ts + 22);
    this.scene.add.image(14 * ts, 4 * ts, 'int_canteen_counter').setOrigin(0, 0).setDepth(4 * ts + 22);
    this.scene.add.image(13 * ts + 8, 4 * ts, 'int_food_display').setOrigin(0, 0).setDepth(4 * ts + 26);

    // Chai / Tea Kettle Station at col 11, row 4
    this.scene.add.image(11 * ts, 4 * ts, 'int_chai_kettle').setOrigin(0, 0).setDepth(4 * ts + 26);

    // Counter solid collision bar (plus side return walls so player stays in customer zone)
    this.addObstacle(4 * ts, 4 * ts + 4, 14 * ts, ts - 2);
    this.addObstacle(4 * ts, 2 * ts, 10, 2 * ts + 4);
    this.addObstacle(18 * ts - 10, 2 * ts, 10, 2 * ts + 4);

    // --- DINING TABLES & CHAIRS ---
    const tables = [
      { c: 4, r: 7 },
      { c: 15, r: 7 },
      { c: 4, r: 10 },
      { c: 15, r: 10 },
    ];
    tables.forEach(({ c, r }) => {
      const x = c * ts;
      const y = r * ts;
      this.scene.add.image(x, y, 'int_dining_table').setOrigin(0, 0).setDepth(y + 24);
      this.addObstacle(x + 4, y + 6, 40, 22);
    });

    // Center Cozy 2-Seat Bench along west & east aisles
    this.scene.add.image(1 * ts + 4, 5 * ts + 8, 'int_water_cooler').setOrigin(0, 0).setDepth(5 * ts + 40);
    this.addObstacle(1 * ts + 8, 5 * ts + 20, 22, 20);

    // Canteen Bulletin / Daily Specials Board on east wall
    this.scene.add.image(19 * ts + 4, 5 * ts + 8, 'prop_bulletin').setOrigin(0, 0).setDepth(5 * ts + 32);
    this.addObstacle(19 * ts + 6, 5 * ts + 16, 24, 18);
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
    const ts = CANTEEN_INT_CONFIG.tileSize;

    this.interactables = [
      {
        id: 'canteen_exit',
        x: 11 * ts,
        y: 13.5 * ts,
        radius: 44,
        title: 'BPUT Canteen Exit',
        prompt: 'Exit to BPUT Campus',
        transition: {
          targetScene: 'CollegeScene',
          spawnX: this.returnData.spawnX,
          spawnY: this.returnData.spawnY,
          direction: this.returnData.direction || 'down',
        },
      },
      {
        id: 'canteen_food_display_west',
        x: 7 * ts,
        y: 5.2 * ts,
        radius: 44,
        title: 'Snacks & Food Display',
        prompt: 'Inspect Food Display',
        dialogue: [
          'Behind the glass display sit hot samosas, crispy patties, sandwiches, and chilled drink bottles.',
          'The warm aroma of fried snacks drifts across the dining hall.',
        ],
      },
      {
        id: 'canteen_chai_counter',
        x: 11.5 * ts,
        y: 5.2 * ts,
        radius: 46,
        title: 'Serving Counter & Chai Station',
        prompt: 'Check Counter & Menu',
        dialogue: [
          'BPUT Canteen Counter — A steaming steel urn of masala chai sits beside neatly stacked cups.',
          'Menu Board: Masala Tea, Samosa, Bread Pakoda, Veg Thali, Maggi, and Cold Drinks.',
        ],
      },
      {
        id: 'canteen_food_display_east',
        x: 14 * ts,
        y: 5.2 * ts,
        radius: 44,
        title: 'Refreshments Display',
        prompt: 'Inspect Refreshments',
        dialogue: [
          'Biscuits, baked puffs, and cool refreshments are lined up on the steel shelves.',
        ],
      },
      {
        id: 'canteen_table_west',
        x: 5.5 * ts,
        y: 8 * ts,
        radius: 42,
        title: 'Canteen Dining Table',
        prompt: 'Inspect Table',
        dialogue: [
          'A cozy laminated dining table with four wooden chairs — a popular spot for quick snacks between lectures.',
        ],
      },
      {
        id: 'canteen_water_cooler',
        x: 2 * ts,
        y: 6.5 * ts,
        radius: 40,
        title: 'Canteen Water Cooler',
        prompt: 'Inspect Water Cooler',
        dialogue: [
          'Cool filtered drinking water available for students.',
        ],
      },
      {
        id: 'canteen_board',
        x: 19.5 * ts,
        y: 6.5 * ts,
        radius: 40,
        title: 'Canteen Notice Board',
        prompt: 'Read Notice',
        dialogue: [
          'Canteen Timings: Open morning through evening. Please return used trays to the counter.',
        ],
      },
    ];
  }

  getZoneAt(playerX, playerY) {
    const ts = CANTEEN_INT_CONFIG.tileSize;
    const row = playerY / ts;
    if (row < 6.2) {
      return 'BPUT Canteen — Serving Counter';
    }
    return 'BPUT Canteen — Dining Hall';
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
