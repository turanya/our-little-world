import {
  BPUT_MAP_CONFIG,
  BPUT_WORLD_WIDTH,
  BPUT_WORLD_HEIGHT,
  BPUT_SPAWN_POINTS,
  BPUT_ROADS,
  BPUT_PLAZAS,
  BPUT_PARK_ZONES,
  BPUT_BUILDINGS,
  BPUT_LANDMARK_PROPS,
  BPUT_TREES,
  BPUT_LAMP_POSTS,
  BPUT_ZONES,
  BPUT_INTERACTABLES,
} from './bputCampusData.js';

export { BPUT_MAP_CONFIG, BPUT_WORLD_WIDTH, BPUT_WORLD_HEIGHT, BPUT_SPAWN_POINTS };

/**
 * BPUTCampusMap builds the historical BPUT Rourkela campus as a modular,
 * multi-layered pixel-art Phaser 3 RPG world.
 *
 * Explicit Layers:
 *  1. groundLayer      - Base lawns, laterite earth outskirts, park lawns, concrete plazas
 *  2. roadLayer        - Asphalt campus roads, lane markings, curbs, highway junction
 *  3. buildingLayer    - Modular buildings, facades, accessible entrances, sealed hostel bridge, signage
 *  4. vegetationLayer  - Trees, flowerbeds, park benches, fountain, canteen tables, lamp posts, gate
 *  5. collisionLayer   - Arcade Physics static bodies (obstaclesGroup)
 *  6. interactiveLayer - Proximity-triggered landmarks, notices, and hostel rules
 */
export default class BPUTCampusMap {
  constructor(scene) {
    this.scene = scene;
    const ts = BPUT_MAP_CONFIG.tileSize;

    this.width = BPUT_WORLD_WIDTH;
    this.height = BPUT_WORLD_HEIGHT;
    this.cols = BPUT_MAP_CONFIG.cols;
    this.rows = BPUT_MAP_CONFIG.rows;

    // 6 Explicit Architectural Layers
    this.groundLayer = scene?.add?.container(0, 0)?.setDepth(0) || null;
    this.roadLayer = scene?.add?.container(0, 0)?.setDepth(10) || null;
    this.buildingLayer = scene?.add?.container(0, 0)?.setDepth(20) || null;
    this.vegetationLayer = scene?.add?.container(0, 0)?.setDepth(30) || null;
    this.obstaclesGroup = scene?.physics?.add?.staticGroup() || null; // collisionLayer
    this.interactiveLayer = []; // interactiveLayer data nodes

    // Alias for InteractionSystem compatibility
    this.interactables = this.interactiveLayer;

    // Pre-convert interactable coordinates from tiles to world pixels
    this.initInteractableNodes(ts);
  }

  /**
   * Returns world pixel spawn coordinates for Rocky (CUPGS) and Anya (NPC).
   */
  getSpawnPoints() {
    const ts = BPUT_MAP_CONFIG.tileSize;
    return {
      rocky: {
        x: BPUT_SPAWN_POINTS.rocky.col * ts + ts / 2,
        y: BPUT_SPAWN_POINTS.rocky.row * ts + ts / 2,
      },
      anya: {
        x: BPUT_SPAWN_POINTS.anya.col * ts + ts / 2,
        y: BPUT_SPAWN_POINTS.anya.row * ts + ts / 2,
      },
    };
  }

  /**
   * Builds all 6 campus layers in order.
   */
  build() {
    this.buildGroundLayer();
    this.buildRoadLayer();
    this.buildBuildingLayer();
    this.buildVegetationLayer();
    this.buildBoundaryCollisions();
  }

  /**
   * Layer 1: Ground Layer (campus grass, outskirts earth, manicured parks, plazas).
   */
  buildGroundLayer() {
    if (!this.scene?.add || !this.groundLayer) return;
    const ts = BPUT_MAP_CONFIG.tileSize;

    // Full campus grass base (1 efficient TileSprite draw call)
    const baseGrass = this.scene.add
      .tileSprite(0, 0, BPUT_WORLD_WIDTH, BPUT_WORLD_HEIGHT, 'bput_grass')
      .setOrigin(0, 0);
    this.groundLayer.add(baseGrass);

    // Northern and Southern laterite earth outskirts (faithful to satellite terrain)
    const northOutskirts = this.scene.add
      .tileSprite(0, 0, BPUT_WORLD_WIDTH, 7 * ts, 'bput_earth')
      .setOrigin(0, 0);
    const southOutskirts = this.scene.add
      .tileSprite(0, 57 * ts, BPUT_WORLD_WIDTH, 7 * ts, 'bput_earth')
      .setOrigin(0, 0);
    this.groundLayer.add([northOutskirts, southOutskirts]);

    // Manicured Park Lawns (BPUT Park & VC Lawn)
    BPUT_PARK_ZONES.forEach((zone) => {
      const lawn = this.scene.add
        .tileSprite(zone.col * ts, zone.row * ts, zone.w * ts, zone.h * ts, 'bput_park_grass')
        .setOrigin(0, 0);
      this.groundLayer.add(lawn);
    });

    // Concrete Plazas & Entrance Courtyards
    BPUT_PLAZAS.forEach((p) => {
      const plaza = this.scene.add
        .tileSprite(p.col * ts, p.row * ts, p.w * ts, p.h * ts, 'bput_plaza')
        .setOrigin(0, 0);
      this.groundLayer.add(plaza);
    });
  }

  /**
   * Layer 2: Road Layer (asphalt network, curbs, lane markings).
   */
  buildRoadLayer() {
    if (!this.scene?.add || !this.roadLayer) return;
    const ts = BPUT_MAP_CONFIG.tileSize;

    // Road curb border layer underneath asphalt
    const curbGraphics = this.scene.add.graphics();
    curbGraphics.fillStyle(0xbdb4a4, 1);
    BPUT_ROADS.forEach((r) => {
      curbGraphics.fillRect(
        r.col * ts - 3,
        r.row * ts - 3,
        r.w * ts + 6,
        r.h * ts + 6
      );
    });
    this.roadLayer.add(curbGraphics);

    // Asphalt surfaces with dashed markings
    BPUT_ROADS.forEach((r) => {
      const key =
        r.orientation === 'h'
          ? 'bput_road_h'
          : r.orientation === 'v'
            ? 'bput_road_v'
            : 'bput_road';

      const roadSprite = this.scene.add
        .tileSprite(r.col * ts, r.row * ts, r.w * ts, r.h * ts, key)
        .setOrigin(0, 0);
      this.roadLayer.add(roadSprite);
    });
  }

  /**
   * Layer 3 & 5: Building Layer + Building Collisions.
   * Renders roof, facade, entrances, sealed hostel doors, and crisp landmark plaques.
   */
  buildBuildingLayer() {
    if (!this.scene?.add || !this.buildingLayer) return;
    const ts = BPUT_MAP_CONFIG.tileSize;

    BPUT_BUILDINGS.forEach((b) => {
      const x = b.col * ts;
      const y = b.row * ts;
      const wPx = b.w * ts;
      const hPx = b.h * ts;

      // Ground drop shadow for 2.5D depth
      const shadow = this.scene.add.graphics();
      shadow.fillStyle(0x10131a, 0.35);
      shadow.fillRect(x + 4, y + 6, wPx, hPx);
      shadow.setDepth(y - 1);

      // Roof area (upper h - 1 rows)
      const roofHeight = Math.max(1, b.h - 1) * ts;
      const roof = this.scene.add
        .tileSprite(x, y, wPx, roofHeight, b.roofKey)
        .setOrigin(0, 0)
        .setDepth(y + hPx - 12);

      // Roof architectural border trim
      const roofBorder = this.scene.add.graphics();
      roofBorder.lineStyle(2, 0x262933, 0.75);
      roofBorder.strokeRect(x + 1, y + 1, wPx - 2, roofHeight - 2);
      roofBorder.setDepth(y + hPx - 11);

      // Front Facade (bottom row of building)
      const facadeY = y + roofHeight;
      const facade = this.scene.add
        .tileSprite(x, facadeY, wPx, ts, b.facadeKey)
        .setOrigin(0, 0)
        .setDepth(y + hPx - 10);

      // Accessible Entrance Doors
      if (b.entrances && b.entrances.length > 0) {
        b.entrances.forEach((ent) => {
          this.scene.add
            .image(ent.col * ts, ent.row * ts, 'bput_entrance')
            .setOrigin(0, 0)
            .setDepth(ent.row * ts + ts - 4);
        });
      }

      // Permanently Sealed Connecting Doors (Ganga Hall <-> Himalaya Hall)
      if (b.isLockedConnector && b.lockedDoorTiles) {
        b.lockedDoorTiles.forEach((dt) => {
          this.scene.add
            .image(dt.col * ts, dt.row * ts, 'bput_locked_door')
            .setOrigin(0, 0)
            .setDepth(dt.row * ts + ts);
        });
      }

      // Crisp Pixel-Art Landmark Plaque on Roof
      if (b.name) {
        const labelX = x + wPx / 2;
        const labelY = y + (b.labelOffsetY || b.h / 2) * ts;

        const labelText = this.scene.add
          .text(labelX, labelY, b.name, {
            fontFamily: '"Courier New", Courier, monospace',
            fontSize: '10px',
            color: '#fdf6e2',
            fontStyle: 'bold',
            backgroundColor: '#1a162bd9',
            padding: { x: 5, y: 2 },
            align: 'center',
          })
          .setOrigin(0.5)
          .setDepth(y + hPx + 20);

        // Keep reference tidy
        this.buildingLayer.add(labelText);
      }

      // Solid Collision Box for the entire building structure
      // Slight top margin allows character head to pass slightly behind roofline naturally
      this.addObstacle(x + 2, y + 10, wPx - 4, hPx - 12);
    });
  }

  /**
   * Layer 4: Vegetation, Props, Landmarks & Lamp Posts (Y-depth sorted).
   */
  buildVegetationLayer() {
    if (!this.scene?.add) return;
    const ts = BPUT_MAP_CONFIG.tileSize;

    // Special Landmark Props (Gate Pillars, Chowk, Fountain, Benches, Tables, Signposts)
    BPUT_LANDMARK_PROPS.forEach((prop) => {
      const x = prop.col * ts;
      const y = prop.row * ts;

      switch (prop.type) {
        case 'gate_pillar': {
          this.scene.add.image(x, y - 16, 'bput_gate_pillar').setOrigin(0, 0).setDepth(y + 28);
          this.addObstacle(x + 4, y + 6, 24, 22);
          break;
        }
        case 'chowk': {
          // Abhigyan Chowk Roundabout Centerpiece (64x64)
          this.scene.add.image(x, y, 'bput_chowk').setOrigin(0, 0).setDepth(y + 44);
          this.addObstacle(x + 8, y + 8, 48, 48);
          // Abhigyan Chowk Plaque
          this.scene.add
            .text(x + 32, y - 10, 'Abhigyan Chowk', {
              fontFamily: '"Courier New", Courier, monospace',
              fontSize: '10px',
              color: '#fdf6e2',
              fontStyle: 'bold',
              backgroundColor: '#1a162bd9',
              padding: { x: 5, y: 2 },
            })
            .setOrigin(0.5)
            .setDepth(y + 80);
          break;
        }
        case 'fountain': {
          this.scene.add.image(x, y, 'prop_fountain').setOrigin(0, 0).setDepth(y + 45);
          this.addObstacle(x + 6, y + 16, 52, 36);
          break;
        }
        case 'bench': {
          this.scene.add.image(x, y, 'prop_bench').setOrigin(0, 0).setDepth(y + 20);
          this.addObstacle(x + 4, y + 14, 40, 14);
          break;
        }
        case 'bulletin': {
          this.scene.add.image(x, y, 'prop_bulletin').setOrigin(0, 0).setDepth(y + 20);
          this.addObstacle(x + 4, y + 12, 24, 18);
          break;
        }
        case 'canteen_table': {
          this.scene.add.image(x, y, 'bput_canteen_table').setOrigin(0, 0).setDepth(y + 24);
          this.addObstacle(x + 4, y + 8, 40, 20);
          break;
        }
        case 'flowerbed': {
          this.scene.add.image(x, y, 'bput_flowerbed').setOrigin(0, 0).setDepth(y + 18);
          this.addObstacle(x + 4, y + 6, 24, 20);
          break;
        }
        case 'signpost': {
          this.scene.add.image(x + 4, y, 'bput_signpost').setOrigin(0, 0).setDepth(y + 26);
          this.addObstacle(x + 8, y + 16, 12, 12);
          break;
        }
        default:
          break;
      }
    });

    // BPUT Main Gate Overhead Banner Sign
    this.scene.add
      .text(87.5 * ts, 16 * ts - 12, 'BPUT MAIN GATE', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '10px',
        color: '#f7eedb',
        fontStyle: 'bold',
        backgroundColor: '#7a3326e6',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(21 * ts + 60);

    // BPUT Park Sign Banner
    this.scene.add
      .text(54 * ts, 10.5 * ts, 'BPUT Park', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '10px',
        color: '#fdf6e2',
        fontStyle: 'bold',
        backgroundColor: '#2d5728e0',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(12 * ts);

    // Shade Trees (64x80 oak/banyan trees with trunk-only collision for 2.5D canopy overlap)
    BPUT_TREES.forEach(({ col, row }) => {
      const x = col * ts;
      const y = row * ts;
      this.scene.add.image(x, y, 'prop_tree').setOrigin(0, 0).setDepth(y + 74);
      this.addObstacle(x + 24, y + 62, 16, 14);
    });

    // Campus Lamp Posts
    BPUT_LAMP_POSTS.forEach(({ col, row }) => {
      const x = col * ts + 8;
      const y = row * ts - 16;
      this.scene.add.image(x, y, 'prop_lamppost').setOrigin(0, 0).setDepth(y + 44);
      this.addObstacle(x + 4, y + 38, 8, 8);
    });
  }

  /**
   * Layer 5: World Perimeter Collision Boundaries.
   */
  buildBoundaryCollisions() {
    this.addObstacle(0, 0, BPUT_WORLD_WIDTH, 8);
    this.addObstacle(0, BPUT_WORLD_HEIGHT - 8, BPUT_WORLD_WIDTH, 8);
    this.addObstacle(0, 0, 8, BPUT_WORLD_HEIGHT);
    this.addObstacle(BPUT_WORLD_WIDTH - 8, 0, 8, BPUT_WORLD_HEIGHT);
  }

  /**
   * Adds a static Arcade Physics obstacle zone to the collision layer.
   */
  addObstacle(x, y, width, height) {
    if (!this.obstacleRects) this.obstacleRects = [];
    this.obstacleRects.push({ x, y, width, height });
    if (!this.scene?.physics || !this.obstaclesGroup) return;
    const zone = this.scene.add.zone(x + width / 2, y + height / 2, width, height);
    this.scene.physics.add.existing(zone, true);
    this.obstaclesGroup.add(zone);
  }

  /**
   * Returns world pixel bounds for BPUT Park (used by AtmosphereSystem drifting leaves).
   */
  getBputParkBounds() {
    const ts = BPUT_MAP_CONFIG.tileSize;
    const park = BPUT_PARK_ZONES[0];
    return {
      x: park.col * ts,
      y: park.row * ts,
      width: park.w * ts,
      height: park.h * ts,
    };
  }

  /**
   * Returns world pixel centers of campus lamp post lanterns for evening lighting glow.
   */
  getLampPostPositions() {
    const ts = BPUT_MAP_CONFIG.tileSize;
    return BPUT_LAMP_POSTS.map(({ col, row }) => ({
      x: col * ts + 16,
      y: row * ts - 5,
    }));
  }

  /**
   * Layer 6: Converts modular interactable definitions into world pixel nodes.
   */
  initInteractableNodes(tileSize) {
    this.interactiveLayer.length = 0;
    BPUT_INTERACTABLES.forEach((item) => {
      this.interactiveLayer.push({
        id: item.id,
        x: item.col * tileSize,
        y: item.row * tileSize,
        radius: item.radius,
        title: item.title,
        prompt: item.prompt,
        dialogue: item.dialogue,
        getDialogue: item.getDialogue || null,
        transition: item.transition || null,
      });
    });
  }

  /**
   * Returns the current BPUT campus zone name for a given world position.
   * Pure JS math (no Phaser dependency) for direct testability.
   */
  getZoneAt(playerX, playerY) {
    const ts = BPUT_MAP_CONFIG.tileSize;
    const col = playerX / ts;
    const row = playerY / ts;

    for (const z of BPUT_ZONES) {
      if (col >= z.col && col <= z.col + z.w && row >= z.row && row <= z.row + z.h) {
        return z.name;
      }
    }

    return 'BPUT Campus Grounds';
  }

  /**
   * Finds the closest interactive landmark within range of the player.
   */
  getNearbyInteractable(playerX, playerY) {
    let closest = null;
    let minDist = Infinity;

    for (const item of this.interactiveLayer) {
      const dist = Math.hypot(playerX - item.x, playerY - item.y);
      if (dist <= item.radius && dist < minDist) {
        minDist = dist;
        closest = item;
      }
    }

    return closest;
  }
}
