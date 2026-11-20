export const MAP_CONFIG = {
  cols: 42,
  rows: 32,
  tileSize: 32,
};

export const WORLD_WIDTH = MAP_CONFIG.cols * MAP_CONFIG.tileSize; // 1344 px
export const WORLD_HEIGHT = MAP_CONFIG.rows * MAP_CONFIG.tileSize; // 1024 px

/**
 * CollegeMap manages tile generation, zone definitions, collision geometry,
 * and interactable object placements for the campus environment.
 */
export default class CollegeMap {
  constructor(scene) {
    this.scene = scene;
    this.obstaclesGroup = scene?.physics?.add?.staticGroup() || null;
    this.interactables = [];
    this.currentZoneName = 'Campus Courtyard & Gardens';

    // Tile layers container
    this.groundLayer = scene?.add?.container(0, 0)?.setDepth(0) || null;
  }

  /**
   * Builds the entire campus: ground surfaces, walls, furniture, nature,
   * collisions, and interactable nodes.
   */
  build() {
    this.createGroundTiles();
    this.createBuildingArchitecture();
    this.createFurnitureAndNature();
    this.createInteractables();
  }

  /**
   * Fills the ground layer with tile surfaces (grass, cobblestone, wood parquet, polished tiles).
   */
  createGroundTiles() {
    if (!this.groundLayer || !this.scene?.add) return;
    const { cols, rows, tileSize } = MAP_CONFIG;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * tileSize;
        const y = r * tileSize;
        let tileKey = 'tile_grass';

        if (r < 10) {
          // Classroom floors
          tileKey = 'tile_wood';
        } else if (r >= 10 && r <= 15) {
          // Corridor floor
          tileKey = 'tile_corridor';
        } else {
          // Outdoor courtyard
          const isMainWalkway = (c >= 19 && c <= 21);
          const isCrossWalkway = (r >= 22 && r <= 23 && c >= 6 && c <= 35);
          const isPlaza = (c >= 16 && c <= 24 && r >= 20 && r <= 25);

          if (isMainWalkway || isCrossWalkway || isPlaza) {
            tileKey = 'tile_path';
          } else {
            tileKey = 'tile_grass';
          }
        }

        const tile = this.scene.add.image(x, y, tileKey).setOrigin(0, 0);
        this.groundLayer.add(tile);
      }
    }
  }

  /**
   * Adds static physics obstacle.
   */
  addObstacle(x, y, width, height, isVisible = false, key = null) {
    if (!this.scene) return;
    let sprite;
    if (isVisible && key && this.scene.add) {
      sprite = this.scene.add.image(x, y, key).setOrigin(0, 0);
      sprite.setDepth(y);
    }

    // Static physics body
    if (this.scene.physics && this.obstaclesGroup) {
      const zone = this.scene.add.zone(x + width / 2, y + height / 2, width, height);
      this.scene.physics.add.existing(zone, true);
      this.obstaclesGroup.add(zone);
    }

    return sprite;
  }

  /**
   * Builds the building structure: perimeter walls, interior dividers, doorways.
   */
  createBuildingArchitecture() {
    if (!this.scene?.add) return;
    const { cols, tileSize } = MAP_CONFIG;

    // 1. Campus Map Outer Bounds (Collision buffers around the map edges)
    this.addObstacle(0, 0, WORLD_WIDTH, 4); // North boundary
    this.addObstacle(0, WORLD_HEIGHT - 4, WORLD_WIDTH, 4); // South boundary
    this.addObstacle(0, 0, 4, WORLD_HEIGHT); // West boundary
    this.addObstacle(WORLD_WIDTH - 4, 0, 4, WORLD_HEIGHT); // East boundary

    // 2. Academic Building Exterior North Wall (r = 1)
    for (let c = 1; c < cols - 1; c++) {
      const x = c * tileSize;
      // Roof coping
      this.scene.add.image(x, 0, 'tile_wall_top').setOrigin(0, 0).setDepth(2);
      // Wall
      const wallKey = (c % 4 === 2) ? 'tile_window' : 'tile_wall_interior';
      this.scene.add.image(x, tileSize, wallKey).setOrigin(0, 0).setDepth(3);
    }
    this.addObstacle(tileSize, 0, (cols - 2) * tileSize, tileSize * 2);

    // 3. Interior Partition Wall between Classrooms (c = 20, r = 2..9)
    for (let r = 2; r <= 9; r++) {
      const x = 20 * tileSize;
      const y = r * tileSize;
      this.scene.add.image(x, y, 'tile_wall_interior').setOrigin(0, 0).setDepth(y);
    }
    this.addObstacle(20 * tileSize, 2 * tileSize, tileSize, 8 * tileSize);

    // 4. Wall separating Classrooms from Corridor (r = 9)
    for (let c = 1; c < cols - 1; c++) {
      if (c === 10 || c === 11 || c === 30 || c === 31) continue; // Doorways
      const x = c * tileSize;
      const y = 9 * tileSize;
      this.scene.add.image(x, y, 'tile_wall_interior').setOrigin(0, 0).setDepth(y);
      this.addObstacle(x, y, tileSize, tileSize);
    }

    // 5. Building South Wall separating Corridor from Courtyard (r = 15)
    for (let c = 1; c < cols - 1; c++) {
      if (c >= 19 && c <= 21) continue; // Main campus exit doors
      const x = c * tileSize;
      const y = 15 * tileSize;
      this.scene.add.image(x, y, 'tile_wall_exterior').setOrigin(0, 0).setDepth(y + 20);
      this.addObstacle(x, y + 10, tileSize, tileSize - 10);
    }

    // West and East Building Exterior Side Walls (r = 2..15)
    for (let r = 2; r <= 15; r++) {
      const y = r * tileSize;
      this.scene.add.image(tileSize, y, 'tile_wall_exterior').setOrigin(0, 0).setDepth(y);
      this.scene.add.image((cols - 2) * tileSize, y, 'tile_wall_exterior').setOrigin(0, 0).setDepth(y);
      this.addObstacle(tileSize, y, tileSize, tileSize);
      this.addObstacle((cols - 2) * tileSize, y, tileSize, tileSize);
    }
  }

  /**
   * Places classroom furniture, library shelves, courtyard trees, fountain, benches, and lighting.
   */
  createFurnitureAndNature() {
    if (!this.scene?.add) return;
    const ts = MAP_CONFIG.tileSize;

    // --- ROOM 101: Creative Writing ---
    this.scene.add.image(9 * ts, 2 * ts + 4, 'prop_blackboard').setOrigin(0, 0).setDepth(2 * ts + 10);
    this.addObstacle(9 * ts, 2 * ts + 4, 64, 28);

    const deskPositions = [
      { c: 4, r: 4 }, { c: 9, r: 4 }, { c: 14, r: 4 },
      { c: 4, r: 6 }, { c: 9, r: 6 }, { c: 14, r: 6 },
    ];
    deskPositions.forEach(({ c, r }) => {
      const x = c * ts;
      const y = r * ts;
      this.scene.add.image(x, y, 'prop_desk').setOrigin(0, 0).setDepth(y + 24);
      this.addObstacle(x + 4, y + 12, 24, 18);
    });

    this.scene.add.image(2 * ts + 2, 4 * ts, 'prop_bookshelf').setOrigin(0, 0).setDepth(4 * ts + 40);
    this.addObstacle(2 * ts + 2, 4 * ts + 16, 28, 30);

    // --- ROOM 102: Oakridge Library & Study Lounge ---
    [23, 26, 33, 36].forEach((c) => {
      const x = c * ts;
      const y = 2 * ts + 4;
      this.scene.add.image(x, y, 'prop_bookshelf').setOrigin(0, 0).setDepth(y + 44);
      this.addObstacle(x + 2, y + 16, 28, 28);
    });

    [{ c: 25, r: 5 }, { c: 32, r: 5 }].forEach(({ c, r }) => {
      const x = c * ts;
      const y = r * ts;
      this.scene.add.image(x, y, 'prop_desk').setOrigin(0, 0).setDepth(y + 24);
      this.addObstacle(x + 4, y + 12, 24, 18);
    });

    // --- CORRIDOR (r = 10..15) ---
    this.scene.add.image(4 * ts, 11 * ts, 'prop_bench').setOrigin(0, 0).setDepth(11 * ts + 20);
    this.addObstacle(4 * ts + 4, 11 * ts + 14, 40, 14);

    this.scene.add.image(35 * ts, 11 * ts, 'prop_bench').setOrigin(0, 0).setDepth(11 * ts + 20);
    this.addObstacle(35 * ts + 4, 11 * ts + 14, 40, 14);

    this.scene.add.image(15 * ts, 10 * ts + 2, 'prop_bulletin').setOrigin(0, 0).setDepth(10 * ts + 18);
    this.addObstacle(15 * ts + 4, 10 * ts + 10, 24, 20);

    // --- COURTYARD & GARDENS (r = 16..31) ---
    this.scene.add.image(19 * ts, 22 * ts, 'prop_fountain').setOrigin(0, 0).setDepth(22 * ts + 45);
    this.addObstacle(19 * ts + 4, 22 * ts + 18, 56, 36);

    this.scene.add.image(17 * ts, 16 * ts, 'prop_bulletin').setOrigin(0, 0).setDepth(16 * ts + 20);
    this.addObstacle(17 * ts + 4, 16 * ts + 12, 24, 18);

    const courtyardBenches = [
      { c: 10, r: 21 },
      { c: 30, r: 21 },
      { c: 14, r: 27 },
      { c: 26, r: 27 },
    ];
    courtyardBenches.forEach(({ c, r }) => {
      const x = c * ts;
      const y = r * ts;
      this.scene.add.image(x, y, 'prop_bench').setOrigin(0, 0).setDepth(y + 20);
      this.addObstacle(x + 4, y + 14, 40, 14);
    });

    const trees = [
      { c: 5, r: 18 },
      { c: 13, r: 18 },
      { c: 27, r: 18 },
      { c: 35, r: 18 },
      { c: 7, r: 25 },
      { c: 33, r: 25 },
      { c: 11, r: 28 },
      { c: 29, r: 28 },
    ];
    trees.forEach(({ c, r }) => {
      const x = c * ts;
      const y = r * ts;
      this.scene.add.image(x, y, 'prop_tree').setOrigin(0, 0).setDepth(y + 76);
      this.addObstacle(x + 24, y + 64, 16, 12);
    });

    const shrubs = [
      { c: 7, r: 16 }, { c: 8, r: 16 },
      { c: 32, r: 16 }, { c: 33, r: 16 },
      { c: 16, r: 20 }, { c: 24, r: 20 },
      { c: 16, r: 25 }, { c: 24, r: 25 },
    ];
    shrubs.forEach(({ c, r }) => {
      const x = c * ts;
      const y = r * ts;
      this.scene.add.image(x, y, 'prop_shrub').setOrigin(0, 0).setDepth(y + 20);
      this.addObstacle(x + 6, y + 12, 20, 16);
    });

    const lampPosts = [
      { c: 18, r: 17 }, { c: 22, r: 17 },
      { c: 17, r: 24 }, { c: 23, r: 24 },
      { c: 18, r: 29 }, { c: 22, r: 29 },
    ];
    lampPosts.forEach(({ c, r }) => {
      const x = c * ts + 8;
      const y = r * ts - 16;
      this.scene.add.image(x, y, 'prop_lamppost').setOrigin(0, 0).setDepth(y + 45);
      this.addObstacle(x + 4, y + 38, 8, 8);
    });
  }

  /**
   * Registers all interactive objects with story-rich, cozy dialogue descriptions.
   */
  createInteractables() {
    const ts = MAP_CONFIG.tileSize;

    this.interactables = [
      {
        id: 'chalkboard',
        x: 10 * ts,
        y: 2 * ts + 16,
        radius: 44,
        title: 'Creative Writing Chalkboard',
        prompt: 'Read Chalkboard',
        dialogue: [
          '"Creative Writing Assignment: Describe a moment when your heart skipped a beat."',
          'Underneath, someone hastily scribbled in blue chalk:',
          '"...When she smiled at me across the courtyard fountain."',
        ],
      },
      {
        id: 'desk_notebook',
        x: 9 * ts + 16,
        y: 4 * ts + 16,
        radius: 36,
        title: 'Student Desk',
        prompt: 'Examine Notebook',
        dialogue: [
          'A spiral notebook lies open to a freshly written poem.',
          '"The autumn leaves drift softly down, between our steps across the town."',
          'A pressed four-leaf clover is tucked inside the back cover.',
        ],
      },
      {
        id: 'library_books',
        x: 26 * ts + 16,
        y: 3 * ts + 20,
        radius: 40,
        title: 'Literature Bookshelf',
        prompt: 'Browse Books',
        dialogue: [
          'Rows of vintage leather-bound classics line the warm oak shelves.',
          'You notice bookmarked copies of Pride and Prejudice and Wuthering Heights.',
          'A soft scent of vanilla paper and cedar fills the quiet reading aisle.',
        ],
      },
      {
        id: 'hallway_bulletin',
        x: 15 * ts + 16,
        y: 10 * ts + 16,
        radius: 36,
        title: 'Campus Notice Board',
        prompt: 'Check Notices',
        dialogue: [
          '📌 Oakridge College Announcements:',
          '• Photography Club: Golden Hour photo walk this Thursday at 5 PM.',
          '• Astronomy Society: Stargazing session on the campus hill this Saturday.',
          '• Lost & Found: Silver heart locket found near the east bench.',
        ],
      },
      {
        id: 'hallway_bench',
        x: 4 * ts + 24,
        y: 11 * ts + 16,
        radius: 40,
        title: 'Hallway Bench',
        prompt: 'Rest on Bench',
        dialogue: [
          'A comfortable wooden bench where students sit before morning lectures.',
          'The floor here is warm from the afternoon sun streaming through the arched windows.',
        ],
      },
      {
        id: 'courtyard_fountain',
        x: 20 * ts,
        y: 23 * ts,
        radius: 48,
        title: 'Courtyard Fountain',
        prompt: 'Inspect Fountain',
        dialogue: [
          'Crystal clear water trickles gently into the stone pool.',
          'Glittering copper coins rest at the bottom, left by students making wishes for exams... and romance.',
        ],
      },
      {
        id: 'courtyard_bulletin',
        x: 17 * ts + 16,
        y: 16 * ts + 16,
        radius: 36,
        title: 'Courtyard Welcome Board',
        prompt: 'Read Welcome Sign',
        dialogue: [
          '🍁 Welcome to Oakridge College!',
          '"In our little world, every encounter is the beginning of an unforgettable chapter."',
        ],
      },
      {
        id: 'garden_bench_west',
        x: 10 * ts + 24,
        y: 21 * ts + 16,
        radius: 42,
        title: 'Quiet Garden Bench',
        prompt: 'Sit and Rest',
        dialogue: [
          'The bench is shaded beneath the golden branches of an ancient oak tree.',
          'Carved into the armrest are faint initials surrounded by a heart: "L + S".',
          'It feels like the most peaceful spot on campus.',
        ],
      },
      {
        id: 'ancient_oak',
        x: 13 * ts + 32,
        y: 19 * ts + 64,
        radius: 44,
        title: 'Centennial Oak Tree',
        prompt: 'Touch Tree Trunk',
        dialogue: [
          'A magnificent centennial oak tree planted over a hundred years ago.',
          'A gentle autumn breeze shakes loose a shower of amber leaves.',
        ],
      },
    ];
  }

  /**
   * Updates zone detection based on player coordinates and returns the current zone name.
   */
  getZoneAt(playerX, playerY) {
    const tileY = Math.floor(playerY / MAP_CONFIG.tileSize);
    const tileX = Math.floor(playerX / MAP_CONFIG.tileSize);

    if (tileY < 10) {
      if (tileX <= 20) {
        return '📚 Room 101 - Creative Writing';
      } else {
        return '📖 Oakridge Campus Library';
      }
    } else if (tileY <= 15) {
      return '🏫 Oakridge Main Hallway';
    } else {
      return '🍁 Campus Courtyard & Gardens';
    }
  }

  /**
   * Finds the closest interactable within interaction range of the player.
   */
  getNearbyInteractable(playerX, playerY) {
    for (const item of this.interactables) {
      const dx = playerX - item.x;
      const dy = playerY - item.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= item.radius) {
        return item;
      }
    }
    return null;
  }
}
