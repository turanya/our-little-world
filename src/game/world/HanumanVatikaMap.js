/**
 * HanumanVatikaMap.js
 * Respectful, peaceful pixel-art garden & shrine grounds for Hanuman Vatika
 * (Chapter 4 — First Date during Hanuman Puja).
 *
 * World size: 28 cols x 22 rows = 896 x 704 px.
 * All environmental descriptions are clearly framed as calm setting atmosphere
 * rather than fabricated historical incidents.
 */

import {
  CHAPTER_4_MEMORIES,
  countVisitedHanumanVatikaSpots,
  markHanumanVatikaSpotVisited,
  buildHanumanVatikaReflectionDialogue,
} from '../../data/storyChapter4.js';

export const HV_CONFIG = {
  cols: 28,
  rows: 22,
  tileSize: 32,
};

export const HV_WIDTH = HV_CONFIG.cols * HV_CONFIG.tileSize;   // 896 px
export const HV_HEIGHT = HV_CONFIG.rows * HV_CONFIG.tileSize;  // 704 px

export default class HanumanVatikaMap {
  constructor(scene, returnData = null) {
    this.scene = scene;
    this.width = HV_WIDTH;
    this.height = HV_HEIGHT;
    this.cols = HV_CONFIG.cols;
    this.rows = HV_CONFIG.rows;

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
    const ts = HV_CONFIG.tileSize;
    return {
      x: 14 * ts,
      y: 18.2 * ts,
      direction: 'up',
    };
  }

  getGardenBounds() {
    const ts = HV_CONFIG.tileSize;
    return {
      x: 2 * ts,
      y: 2 * ts,
      width: 24 * ts,
      height: 17 * ts,
    };
  }

  /**
   * Brass diya lamp centers for soft warm glow during evening visits.
   */
  getLampPositions() {
    const ts = HV_CONFIG.tileSize;
    return [
      { x: 11.4 * ts, y: 6.4 * ts },
      { x: 16.6 * ts, y: 6.4 * ts },
      { x: 5.4 * ts, y: 10.4 * ts },
      { x: 22.4 * ts, y: 10.4 * ts },
      { x: 11.5 * ts, y: 16.6 * ts },
      { x: 16.5 * ts, y: 16.6 * ts },
    ];
  }

  build() {
    this.buildGroundAndPaths();
    this.buildWallsAndShrine();
    this.buildGardenProps();
  }

  buildGroundAndPaths() {
    if (!this.scene?.add || !this.groundLayer) return;
    const ts = HV_CONFIG.tileSize;

    // Lush peaceful garden lawn across the entire compound
    const lawn = this.scene.add
      .tileSprite(0, 0, HV_WIDTH, HV_HEIGHT, 'hv_tile_grass')
      .setOrigin(0, 0);

    // Central north-south sandstone promenade from Entrance Arch to Main Shrine Courtyard
    const mainWalk = this.scene.add
      .tileSprite(12 * ts, 5 * ts, 4 * ts, 15 * ts, 'hv_tile_stone')
      .setOrigin(0, 0);

    // Upper Shrine Courtyard plaza
    const upperPlaza = this.scene.add
      .tileSprite(8 * ts, 4 * ts, 12 * ts, 4 * ts, 'hv_tile_stone')
      .setOrigin(0, 0);

    // East-west garden cross-walkway connecting Puja Pavilion & Lotus Pond
    const crossWalk = this.scene.add
      .tileSprite(3 * ts, 11 * ts, 22 * ts, 2 * ts, 'hv_tile_stone')
      .setOrigin(0, 0);

    // South entrance forecourt
    const southCourt = this.scene.add
      .tileSprite(10 * ts, 17 * ts, 8 * ts, 3 * ts, 'hv_tile_stone')
      .setOrigin(0, 0);

    this.groundLayer.add([lawn, mainWalk, upperPlaza, crossWalk, southCourt]);
  }

  buildWallsAndShrine() {
    if (!this.scene?.add) return;
    const { cols, rows, tileSize: ts } = HV_CONFIG;

    // North & South sandstone boundary walls (south entrance opening at cols 12..15)
    for (let c = 0; c < cols; c++) {
      this.scene.add.image(c * ts, 0, 'hv_wall_stone').setOrigin(0, 0).setDepth(20);
      if (c < 12 || c > 15) {
        this.scene.add.image(c * ts, (rows - 1) * ts, 'hv_wall_stone').setOrigin(0, 0).setDepth((rows - 1) * ts + 20);
      }
    }
    this.addObstacle(0, 0, HV_WIDTH, ts);
    this.addObstacle(0, (rows - 1) * ts, 12 * ts, ts);
    this.addObstacle(16 * ts, (rows - 1) * ts, 12 * ts, ts);
    // Invisible edge stop right below entrance arch so player exits via [E]
    this.addObstacle(12 * ts, (rows - 1) * ts + 22, 4 * ts, ts);

    // West & East boundary walls
    for (let r = 1; r < rows - 1; r++) {
      this.scene.add.image(0, r * ts, 'hv_wall_stone').setOrigin(0, 0).setDepth(r * ts + 10);
      this.scene.add.image((cols - 1) * ts, r * ts, 'hv_wall_stone').setOrigin(0, 0).setDepth(r * ts + 10);
    }
    this.addObstacle(0, 0, ts, HV_HEIGHT);
    this.addObstacle((cols - 1) * ts, 0, ts, HV_HEIGHT);

    // Entrance Archway at south gate (cols 12.5..15.5, row 18.8)
    this.scene.add
      .image(14 * ts, 19.6 * ts, 'hv_toran_arch')
      .setOrigin(0.5, 0.5)
      .setDepth(20 * ts + 30);

    this.scene.add
      .text(14 * ts, 20.6 * ts, 'HANUMAN VATIKA GATE • EXIT TO BPUT', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '8.5px',
        color: '#fdf6e2',
        fontStyle: 'bold',
        backgroundColor: '#1a162bd9',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(21 * ts + 40);

    // Main Respectful Hanuman Shrine Pavilion (centered north: col 14, row 3.6)
    this.scene.add
      .image(14 * ts, 3.6 * ts, 'hv_shrine_pavilion')
      .setOrigin(0.5, 0.5)
      .setDepth(4.8 * ts);
    this.addObstacle(14 * ts - 56, 3.6 * ts - 22, 112, 58);

    this.scene.add
      .text(14 * ts, 1.55 * ts, 'HANUMAN VATIKA SHRINE', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '9px',
        color: '#ffe8b6',
        fontStyle: 'bold',
        backgroundColor: '#2c1812d9',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(6 * ts);

    // West Hanuman Puja Offering Mandap (col 5.5, row 8.6)
    this.scene.add
      .image(5.5 * ts, 8.6 * ts, 'hv_puja_mandap')
      .setOrigin(0.5, 0.5)
      .setDepth(9.4 * ts);
    this.addObstacle(5.5 * ts - 26, 8.6 * ts - 8, 52, 30);
  }

  buildGardenProps() {
    if (!this.scene?.add) return;
    const ts = HV_CONFIG.tileSize;

    // Serene Lotus Pond (East Garden: col 21.8, row 8.2)
    this.scene.add
      .image(21.8 * ts, 8.2 * ts, 'hv_lotus_pond')
      .setOrigin(0.5, 0.5)
      .setDepth(8.8 * ts);
    this.addObstacle(21.8 * ts - 38, 8.2 * ts - 24, 76, 48);

    // Brass Diya Stands flanking walkways & shrine
    this.getLampPositions().forEach(({ x, y }) => {
      this.scene.add.image(x, y, 'hv_diya_stand').setOrigin(0.5, 0.5).setDepth(y + 10);
      this.addObstacle(x - 6, y + 2, 12, 10);
    });

    // Marigold Flower Beds lining the garden paths
    const flowerBeds = [
      { c: 9.2, r: 9.4 },
      { c: 18.8, r: 9.4 },
      { c: 9.2, r: 14.5 },
      { c: 18.8, r: 14.5 },
    ];
    flowerBeds.forEach(({ c, r }) => {
      this.scene.add.image(c * ts, r * ts, 'hv_marigold_bed').setOrigin(0.5, 0.5).setDepth(r * ts + 6);
      this.addObstacle(c * ts - 22, r * ts - 6, 44, 16);
    });

    // Quiet Stone Garden Benches (West & East shaded reflection pavilion)
    const benches = [
      { c: 5.5, r: 15.2 },
      { c: 22.0, r: 15.2 },
    ];
    benches.forEach(({ c, r }) => {
      this.scene.add.image(c * ts, r * ts, 'hv_stone_bench').setOrigin(0.5, 0.5).setDepth(r * ts + 10);
      this.addObstacle(c * ts - 20, r * ts - 4, 40, 14);
    });

    // Sacred Shade Trees framing the four calm garden corners
    const trees = [
      { c: 3.4, r: 3.6 },
      { c: 24.6, r: 3.6 },
      { c: 3.2, r: 17.5 },
      { c: 24.8, r: 17.5 },
    ];
    trees.forEach(({ c, r }) => {
      this.scene.add.image(c * ts, r * ts, 'hv_sacred_tree').setOrigin(0.5, 0.5).setDepth(r * ts + 22);
      this.addObstacle(c * ts - 14, r * ts + 10, 28, 18);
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
    const ts = HV_CONFIG.tileSize;

    this.interactables = [
      {
        id: 'hv_exit_gate',
        x: 14 * ts,
        y: 19.2 * ts,
        radius: 52,
        title: 'Hanuman Vatika Entrance',
        prompt: 'Return to BPUT Campus',
        transition: {
          targetScene: 'CollegeScene',
          spawnX: this.returnData.spawnX,
          spawnY: this.returnData.spawnY,
          direction: this.returnData.direction || 'left',
        },
      },
      {
        id: 'hv_shrine_courtyard',
        x: 14 * ts,
        y: 5.8 * ts,
        radius: 58,
        title: 'Main Shrine Courtyard',
        prompt: 'Pause at Courtyard',
        getDialogue: () => [
          {
            speaker: 'Hanuman Vatika (Peaceful Atmosphere)',
            text: 'The sandstone courtyard is calm and unhurried, framed by saffron banners, marigold garlands, and the gentle scent of incense during Hanuman Puja.',
            onEnter: (s) => markHanumanVatikaSpotVisited(s, 'hv_visited_shrine_courtyard'),
          },
          {
            speaker: 'Hanuman Vatika (Peaceful Atmosphere)',
            text: 'You and Anya pause quietly together in respectful stillness before continuing along the garden path.',
          },
        ],
      },
      {
        id: 'hv_puja_mandap',
        x: 5.5 * ts,
        y: 10.2 * ts,
        radius: 54,
        title: 'Hanuman Puja Pavilion',
        prompt: 'Observe Puja Lamps',
        getDialogue: () => [
          {
            speaker: 'Hanuman Puja Pavilion (Peaceful Atmosphere)',
            text: 'Small brass oil lamps flicker steadily beneath the ochre canopy while fresh marigolds rest along the pavilion steps.',
            onEnter: (s) => markHanumanVatikaSpotVisited(s, 'hv_visited_puja_mandap'),
          },
        ],
      },
      {
        id: 'hv_lotus_pond',
        x: 21.8 * ts,
        y: 10.2 * ts,
        radius: 56,
        title: 'Quiet Lotus Pond',
        prompt: 'Look at Lotus Pond',
        getDialogue: () => [
          {
            speaker: 'Garden Lotus Pond (Peaceful Atmosphere)',
            text: 'Still water mirrors the sky and shaded trees, with soft pink lotus blossoms resting among green lily pads.',
            onEnter: (s) => markHanumanVatikaSpotVisited(s, 'hv_visited_lotus_pond'),
          },
        ],
      },
      {
        id: 'hv_marigold_garden',
        x: 9.2 * ts,
        y: 15.2 * ts,
        radius: 48,
        title: 'Marigold Garden Bed',
        prompt: 'Admire Marigolds',
        getDialogue: () => [
          {
            speaker: 'Garden Walkway (Peaceful Atmosphere)',
            text: 'Bright orange and golden marigolds line the sandstone walkway, adding warm color to the temple garden.',
            onEnter: (s) => markHanumanVatikaSpotVisited(s, 'hv_visited_marigold_garden'),
          },
        ],
      },
      {
        id: 'hv_reflection_pavilion',
        x: 22.0 * ts,
        y: 14.5 * ts,
        radius: 54,
        title: 'Quiet Garden Bench',
        prompt: 'Sit & Reflect Together',
        getDialogue: (story) => {
          if (story && story.hasMemory(CHAPTER_4_MEMORIES.hanumanVatikaDate.id)) {
            return [
              {
                speaker: 'Quiet Garden Bench (Peaceful Atmosphere)',
                text: 'A calm stone bench beneath the garden trees — a peaceful place to sit together during your visit to Hanuman Vatika.',
              },
            ];
          }

          const visited = countVisitedHanumanVatikaSpots(story);
          if (visited < 2) {
            return [
              {
                speaker: 'Quiet Garden Bench',
                text: `A shaded stone bench overlooking the garden. Walk around Hanuman Vatika with Anya a little first (${visited}/2 quiet spots visited: Shrine Courtyard, Puja Pavilion, Lotus Pond, or Marigold Walkway).`,
              },
            ];
          }

          return buildHanumanVatikaReflectionDialogue(story);
        },
      },
    ];
  }

  getZoneAt(playerX, playerY) {
    const ts = HV_CONFIG.tileSize;
    const col = playerX / ts;
    const row = playerY / ts;

    if (row < 8.2 && col >= 8 && col <= 20) {
      return 'Hanuman Vatika — Shrine Courtyard';
    }
    if (col < 10 && row < 12) {
      return 'Hanuman Vatika — Puja Pavilion';
    }
    if (col > 18 && row < 12) {
      return 'Hanuman Vatika — Lotus Pond';
    }
    return 'Hanuman Vatika — Temple Gardens';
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
