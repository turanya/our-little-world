/**
 * PlutoneMallMap.js
 * Grounded, detailed pixel-art shopping mall map for Milestone 15:
 * Rocky and Anya's date at Plutone Mall (Moana 2 & Food Court).
 *
 * Map Dimensions: 32 cols x 24 rows = 1024 x 768 px (32px tile size).
 *
 * Wings & Zones:
 *  - West Wing: Plutone Cinemas (Auditorium 3, Box Office, Moana 2 poster, Concessions)
 *  - East Wing: Food Court (Food Stalls "Tasty Bites" & "Fresh Delights", Dining Tables, Booths)
 *  - Central Atrium: Grand Mall Signage, Glass Railings, Planters, Directory Totem, Benches
 *  - South Wing: Grand Glass Sliding Doors & Exit back to BPUT Campus.
 */

import {
  CHAPTER_5_MEMORIES,
  CHAPTER_5_QUESTS,
  buildPlutoneMallCinemaDialogue,
  buildPlutoneMallFoodCourtDialogue,
} from '../../data/storyChapter5.js';

export const PM_CONFIG = {
  cols: 32,
  rows: 24,
  tileSize: 32,
};

export const PM_WIDTH = PM_CONFIG.cols * PM_CONFIG.tileSize;   // 1024 px
export const PM_HEIGHT = PM_CONFIG.rows * PM_CONFIG.tileSize;  // 768 px

export default class PlutoneMallMap {
  constructor(scene, returnData = null) {
    this.scene = scene;
    this.width = PM_WIDTH;
    this.height = PM_HEIGHT;
    this.cols = PM_CONFIG.cols;
    this.rows = PM_CONFIG.rows;

    this.returnData = returnData || {
      spawnX: 85 * 32,
      spawnY: 19 * 32,
      direction: 'left',
    };

    this.groundLayer = scene?.add?.container(0, 0)?.setDepth(0) || null;
    this.obstaclesGroup = scene?.physics?.add?.staticGroup() || null;
    this.obstacleRects = [];
    this.interactables = [];

    this.initInteractables();
  }

  getSpawnPoint() {
    const ts = PM_CONFIG.tileSize;
    return {
      x: 16 * ts,
      y: 20.5 * ts,
      direction: 'up',
    };
  }

  getMallBounds() {
    const ts = PM_CONFIG.tileSize;
    return {
      x: 1 * ts,
      y: 2 * ts,
      width: 30 * ts,
      height: 20 * ts,
    };
  }

  build() {
    this.buildFloors();
    this.buildWallsAndPerimeter();
    this.buildCinemaWing();
    this.buildFoodCourtWing();
    this.buildAtriumDecorations();
  }

  buildFloors() {
    if (!this.scene?.add || !this.groundLayer) return;
    const ts = PM_CONFIG.tileSize;

    // 1. Polished marble floor base across entire mall
    const baseFloor = this.scene.add
      .tileSprite(0, 0, PM_WIDTH, PM_HEIGHT, 'pm_floor_tile')
      .setOrigin(0, 0);
    this.groundLayer.add(baseFloor);

    // 2. Decorative pattern runner pathways
    // Central North-South atrium promenade
    const centralPromenade = this.scene.add
      .tileSprite(14 * ts, 3 * ts, 4 * ts, 18 * ts, 'pm_floor_pattern')
      .setOrigin(0, 0);
    this.groundLayer.add(centralPromenade);

    // West East walkway connecting Cinema and Food Court
    const crossWalk = this.scene.add
      .tileSprite(2 * ts, 10 * ts, 28 * ts, 2 * ts, 'pm_floor_pattern')
      .setOrigin(0, 0);
    this.groundLayer.add(crossWalk);

    // Food court seating zone decorative borders
    const foodCourtBorder = this.scene.add
      .tileSprite(19 * ts, 3 * ts, 11 * ts, 17 * ts, 'pm_floor_pattern')
      .setOrigin(0, 0)
      .setAlpha(0.35);
    this.groundLayer.add(foodCourtBorder);
  }

  buildWallsAndPerimeter() {
    if (!this.scene?.add) return;
    const ts = PM_CONFIG.tileSize;

    // North Storefront / Fascia Walls (row 0 to 2)
    for (let c = 0; c < PM_CONFIG.cols; c++) {
      for (let r = 0; r < 2; r++) {
        const wall = this.scene.add
          .image(c * ts + 16, r * ts + 16, 'pm_wall_mall')
          .setOrigin(0.5, 0.5)
          .setDepth(r * ts + 16);
      }
    }
    // North wall solid obstacle
    this.addObstacle(0, 0, PM_WIDTH, 2 * ts);

    // West perimeter wall
    for (let r = 2; r < PM_CONFIG.rows; r++) {
      this.scene.add
        .image(16, r * ts + 16, 'pm_wall_mall')
        .setOrigin(0.5, 0.5)
        .setDepth(r * ts + 16);
    }
    this.addObstacle(0, 0, ts, PM_HEIGHT);

    // East perimeter wall
    for (let r = 2; r < PM_CONFIG.rows; r++) {
      this.scene.add
        .image((PM_CONFIG.cols - 1) * ts + 16, r * ts + 16, 'pm_wall_mall')
        .setOrigin(0.5, 0.5)
        .setDepth(r * ts + 16);
    }
    this.addObstacle((PM_CONFIG.cols - 1) * ts, 0, ts, PM_HEIGHT);

    // South perimeter wall (with entrance opening at cols 14-17)
    // Left south wall: cols 0-13
    this.addObstacle(0, 22 * ts, 14 * ts, 2 * ts);
    for (let c = 0; c < 14; c++) {
      this.scene.add
        .image(c * ts + 16, 23 * ts + 16, 'pm_wall_mall')
        .setOrigin(0.5, 0.5)
        .setDepth(23 * ts + 16);
    }
    // Right south wall: cols 18-31
    this.addObstacle(18 * ts, 22 * ts, 14 * ts, 2 * ts);
    for (let c = 18; c < PM_CONFIG.cols; c++) {
      this.scene.add
        .image(c * ts + 16, 23 * ts + 16, 'pm_wall_mall')
        .setOrigin(0.5, 0.5)
        .setDepth(23 * ts + 16);
    }

    // Grand Entrance Glass Doors at cols 14-17, row 22
    this.scene.add
      .image(16 * ts, 22.4 * ts, 'pm_entrance_doors')
      .setOrigin(0.5, 0.5)
      .setDepth(22.4 * ts);
  }

  buildCinemaWing() {
    if (!this.scene?.add) return;
    const ts = PM_CONFIG.tileSize;

    // Cinema Marquee above entrance doors
    this.scene.add
      .image(6 * ts, 1.8 * ts, 'pm_cinema_marquee')
      .setOrigin(0.5, 0.5)
      .setDepth(1.8 * ts + 10);

    // Cinema Auditorium 3 double doors
    this.scene.add
      .image(6 * ts, 2.7 * ts, 'pm_cinema_doors')
      .setOrigin(0.5, 0.5)
      .setDepth(2.7 * ts + 5);

    // Moana 2 Inspired Ocean Adventure Poster (Col 9.5, Row 2.5)
    this.scene.add
      .image(9.5 * ts, 2.5 * ts, 'pm_poster_ocean')
      .setOrigin(0.5, 0.5)
      .setDepth(2.5 * ts + 5);

    // General Adventure movie poster (Col 2.5, Row 2.5)
    this.scene.add
      .image(2.5 * ts, 2.5 * ts, 'pm_poster_adventure')
      .setOrigin(0.5, 0.5)
      .setDepth(2.5 * ts + 5);

    // Ticket Box Office Counter (Col 5, Row 6.5)
    this.scene.add
      .image(5 * ts, 6.5 * ts, 'pm_box_office')
      .setOrigin(0.5, 0.5)
      .setDepth(6.5 * ts + 10);
    this.addObstacle(5 * ts - 26, 6.5 * ts - 10, 52, 22);

    // Concession Stand (Col 9, Row 6.5)
    this.scene.add
      .image(9 * ts, 6.5 * ts, 'pm_concession_stand')
      .setOrigin(0.5, 0.5)
      .setDepth(6.5 * ts + 10);
    this.addObstacle(9 * ts - 26, 6.5 * ts - 10, 52, 22);

    // Cinema Waiting Lounge Benches
    const cinemaBenches = [
      { c: 4.5, r: 14 },
      { c: 9.5, r: 14 },
    ];
    cinemaBenches.forEach(({ c, r }) => {
      this.scene.add
        .image(c * ts, r * ts, 'pm_mall_bench')
        .setOrigin(0.5, 0.5)
        .setDepth(r * ts + 8);
      this.addObstacle(c * ts - 22, r * ts - 4, 44, 14);
    });

    // Glass railing separating cinema lounge from lower mall passage
    for (let c = 2; c <= 11; c++) {
      this.scene.add
        .image(c * ts + 16, 17 * ts + 16, 'pm_glass_railing')
        .setOrigin(0.5, 0.5)
        .setDepth(17 * ts + 16);
    }
    this.addObstacle(2 * ts, 17 * ts + 8, 10 * ts, 16);
  }

  buildFoodCourtWing() {
    if (!this.scene?.add) return;
    const ts = PM_CONFIG.tileSize;

    // Food Stall Counter 1: "Tasty Bites" (Col 22, Row 2.5)
    this.scene.add
      .image(22 * ts, 2.5 * ts, 'pm_food_counter_1')
      .setOrigin(0.5, 0.5)
      .setDepth(2.5 * ts + 10);
    this.addObstacle(22 * ts - 30, 2.5 * ts - 10, 60, 24);

    // Food Stall Counter 2: "Fresh Delights" (Col 27, Row 2.5)
    this.scene.add
      .image(27 * ts, 2.5 * ts, 'pm_food_counter_2')
      .setOrigin(0.5, 0.5)
      .setDepth(2.5 * ts + 10);
    this.addObstacle(27 * ts - 30, 2.5 * ts - 10, 60, 24);

    // Upper Dining Tables (Row 7)
    const upperTables = [
      { c: 21, r: 7 },
      { c: 25, r: 7 },
      { c: 29, r: 7 },
    ];
    upperTables.forEach(({ c, r }) => {
      this.scene.add
        .image(c * ts, r * ts, 'pm_food_table')
        .setOrigin(0.5, 0.5)
        .setDepth(r * ts + 10);
      this.addObstacle(c * ts - 18, r * ts - 8, 36, 20);
    });

    // Central Dining Table — Rocky and Anya's date table (Col 22, Row 11.5)
    this.scene.add
      .image(22 * ts, 11.5 * ts, 'pm_food_table')
      .setOrigin(0.5, 0.5)
      .setDepth(11.5 * ts + 10);
    this.addObstacle(22 * ts - 18, 11.5 * ts - 8, 36, 20);

    // Cozy Food Court Booths (Row 11.5 & Row 16)
    const booths = [
      { c: 27.5, r: 11.5 },
      { c: 22, r: 16 },
      { c: 27.5, r: 16 },
    ];
    booths.forEach(({ c, r }) => {
      this.scene.add
        .image(c * ts, r * ts, 'pm_food_booth')
        .setOrigin(0.5, 0.5)
        .setDepth(r * ts + 10);
      this.addObstacle(c * ts - 22, r * ts - 8, 44, 22);
    });
  }

  buildAtriumDecorations() {
    if (!this.scene?.add) return;
    const ts = PM_CONFIG.tileSize;

    // Glowing Grand Signage: "PLUTONE MALL" (Col 16, Row 1.5)
    this.scene.add
      .image(16 * ts, 1.5 * ts, 'pm_mall_sign')
      .setOrigin(0.5, 0.5)
      .setDepth(1.5 * ts + 10);

    // Digital Directory Totem Kiosk (Col 16, Row 9)
    this.scene.add
      .image(16 * ts, 9 * ts, 'pm_directory')
      .setOrigin(0.5, 0.5)
      .setDepth(9 * ts + 10);
    this.addObstacle(16 * ts - 10, 9 * ts - 4, 20, 16);

    // Indoor Planters lining the central walkway
    const planters = [
      { c: 13.5, r: 5 },
      { c: 18.5, r: 5 },
      { c: 13.5, r: 13 },
      { c: 18.5, r: 13 },
      { c: 13.5, r: 18 },
      { c: 18.5, r: 18 },
    ];
    planters.forEach(({ c, r }) => {
      this.scene.add
        .image(c * ts, r * ts, 'pm_mall_planter')
        .setOrigin(0.5, 0.5)
        .setDepth(r * ts + 8);
      this.addObstacle(c * ts - 14, r * ts - 4, 28, 16);
    });

    // Central Atrium Benches
    const atriumBenches = [
      { c: 13.5, r: 9 },
      { c: 18.5, r: 9 },
    ];
    atriumBenches.forEach(({ c, r }) => {
      this.scene.add
        .image(c * ts, r * ts, 'pm_mall_bench')
        .setOrigin(0.5, 0.5)
        .setDepth(r * ts + 8);
      this.addObstacle(c * ts - 22, r * ts - 4, 44, 14);
    });
  }

  addObstacle(x, y, width, height) {
    this.obstacleRects.push({ x, y, width, height });
    if (!this.scene?.physics || !this.obstaclesGroup) return;
    const zone = this.scene.add.zone(x + width / 2, y + height / 2, width, height);
    this.scene.physics.add.existing(zone, true);
    this.obstaclesGroup.add(zone);
  }

  initInteractables() {
    const ts = PM_CONFIG.tileSize;

    this.interactables = [
      // 1. Entrance / Exit Doors returning to BPUT Campus
      {
        id: 'pm_exit_doors',
        x: 16 * ts,
        y: 22 * ts,
        radius: 52,
        title: 'Plutone Mall Main Entrance',
        prompt: 'Return to BPUT Campus',
        transition: {
          targetScene: 'CollegeScene',
          spawnX: this.returnData.spawnX,
          spawnY: this.returnData.spawnY,
          direction: this.returnData.direction || 'left',
        },
      },

      // 2. Cinema Box Office (Ticket counter & Moana 2 interaction)
      {
        id: 'pm_cinema_box_office',
        x: 5 * ts,
        y: 6.5 * ts,
        radius: 54,
        title: 'Cinema Box Office',
        prompt: 'Buy Tickets / Watch Moana 2',
        getDialogue: (story) => buildPlutoneMallCinemaDialogue(story),
      },

      // 3. Cinema Auditorium 3 Entrance Doors
      {
        id: 'pm_cinema_doors',
        x: 6 * ts,
        y: 3.5 * ts,
        radius: 54,
        title: 'Auditorium 3 (Moana 2)',
        prompt: 'Cinema Entrance',
        getDialogue: (story) => buildPlutoneMallCinemaDialogue(story),
      },

      // 4. Moana 2 Ocean Adventure Movie Poster
      {
        id: 'pm_poster_ocean',
        x: 9.5 * ts,
        y: 3.5 * ts,
        radius: 46,
        title: 'Moana 2 Poster',
        prompt: 'Inspect Poster',
        getDialogue: () => [
          {
            speaker: 'Cinema Poster — Moana 2',
            text: 'A vibrant cinema poster displaying an ocean voyaging adventure under starry night skies. Island peaks rise beyond glowing turquoise waves as a traditional outrigger canoe sails into the horizon.',
          },
        ],
      },

      // 5. Adventure Movie Poster
      {
        id: 'pm_poster_adventure',
        x: 2.5 * ts,
        y: 3.5 * ts,
        radius: 46,
        title: 'Cinema Showcase Poster',
        prompt: 'Inspect Poster',
        getDialogue: () => [
          {
            speaker: 'Cinema Poster',
            text: 'A colorful animated feature poster showing twilight mountain peaks and golden sunset horizons.',
          },
        ],
      },

      // 6. Concessions Counter
      {
        id: 'pm_concessions',
        x: 9 * ts,
        y: 6.5 * ts,
        radius: 50,
        title: 'Cinema Concessions',
        prompt: 'Order Snacks',
        getDialogue: () => [
          {
            speaker: 'Cinema Concessions',
            text: 'Fresh warm buttery popcorn pops inside the heated glass cabinet alongside cold sodas and treats.',
          },
        ],
      },

      // 7. Food Court Stall 1: "Tasty Bites"
      {
        id: 'pm_food_counter_1',
        x: 22 * ts,
        y: 3.5 * ts,
        radius: 52,
        title: 'Tasty Bites Counter',
        prompt: 'Read Menu',
        getDialogue: () => [
          {
            speaker: 'Tasty Bites Counter',
            text: 'The illuminated menu displays warm rolls, fresh street-style snacks, savory noodles, and hot beverages ready to order.',
          },
        ],
      },

      // 8. Food Court Stall 2: "Fresh Delights"
      {
        id: 'pm_food_counter_2',
        x: 27 * ts,
        y: 3.5 * ts,
        radius: 52,
        title: 'Fresh Delights Counter',
        prompt: 'Read Menu',
        getDialogue: () => [
          {
            speaker: 'Fresh Delights Counter',
            text: 'A clean subway-tiled counter with fruit smoothies, chilled juices, soft-serve ice cream, and bakery sweets.',
          },
        ],
      },

      // 9. Main Dining Table (Rocky and Anya date meal & Memory 7 unlock)
      {
        id: 'pm_dining_table_main',
        x: 22 * ts,
        y: 11.5 * ts,
        radius: 54,
        title: 'Food Court Table',
        prompt: 'Sit at Table / Eat Together',
        getDialogue: (story) => buildPlutoneMallFoodCourtDialogue(story),
      },

      // 10. Digital Directory Totem Kiosk
      {
        id: 'pm_directory',
        x: 16 * ts,
        y: 9 * ts,
        radius: 46,
        title: 'Mall Directory',
        prompt: 'View Directory',
        getDialogue: () => [
          {
            speaker: 'Plutone Mall Directory',
            text: 'West Wing: Plutone Cinemas (Auditorium 3: Moana 2, Box Office, Concessions).\nEast Wing: Food Court (Tasty Bites, Fresh Delights, Dining Tables & Booths).\nSouth: Main Entrance & Exit to Rourkela / BPUT.',
          },
        ],
      },
    ];
  }

  getZoneAt(playerX, playerY) {
    const col = playerX / PM_CONFIG.tileSize;
    if (col < 12) {
      return 'Plutone Cinemas';
    }
    if (col > 18) {
      return 'Food Court';
    }
    return 'Plutone Mall — Central Atrium';
  }

  getLocationLabel(playerX, playerY) {
    return this.getZoneAt(playerX, playerY);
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
