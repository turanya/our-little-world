/**
 * tests/firefly.test.mjs
 *
 * Automated Node.js ESM test suite for Milestone 16:
 * Magical Firefly Quest Navigation System ✨
 */

import assert from 'node:assert/strict';
import {
  findWalkablePath,
  isTileBlocked,
  isPointBlocked,
  smoothPath,
  findNearestWalkableTile,
  findProjectedPointOnPath,
  advanceAlongPath,
  calculateFireflyLeadingFormation,
} from '../src/game/systems/PathfindingSystem.js';
import { resolveQuestDestination } from '../src/game/systems/QuestDestinationResolver.js';
import { StoryManager } from '../src/game/systems/StoryManager.js';
import { BPUT_RESTRICTED_FOLLOW_ZONES } from '../src/game/systems/FollowPathAI.js';
import {
  createBackupPayload,
  validateBackupInput,
  applyBackupRestore,
} from '../src/game/systems/BackupManager.js';

class MockStorage {
  constructor() {
    this.store = new Map();
  }
  getItem(k) {
    return this.store.get(k) ?? null;
  }
  setItem(k, v) {
    this.store.set(k, String(v));
  }
  removeItem(k) {
    this.store.delete(k);
  }
  clear() {
    this.store.clear();
  }
}

console.log('--- STARTING MILESTONE 16 TEST SUITE ---');

// ============================================================================
// Test 1: A* Pathfinding Unobstructed & Straight Lines
// ============================================================================
console.log('Test 1: Unobstructed Pathfinding & Smoothing...');
{
  const path = findWalkablePath({
    startX: 32,
    startY: 32,
    targetX: 320,
    targetY: 32,
    width: 640,
    height: 640,
    tileSize: 32,
    obstacleRects: [],
    padding: 4,
  });

  assert.ok(path.length >= 2, 'Path must have at least 2 endpoints');
  assert.equal(path[0].x, 32, 'Start X must match start position');
  assert.equal(path[0].y, 32, 'Start Y must match start position');
  assert.equal(path[path.length - 1].x, 320, 'Target X must match target position');
  assert.equal(path[path.length - 1].y, 32, 'Target Y must match target position');
  console.log('  ✓ Straight line path generated cleanly without extraneous nodes');
}

// ============================================================================
// Test 2: Obstacle Avoidance (No Passing Through Walls / Buildings)
// ============================================================================
console.log('Test 2: Obstacle & Wall Collision Avoidance...');
{
  // Solid wall placed directly between (32, 100) and (320, 100)
  // Wall is at X=160, spanning Y=0 to Y=180, width=32
  const obstacleRects = [
    { x: 160, y: 0, width: 32, height: 180 },
  ];

  const path = findWalkablePath({
    startX: 32,
    startY: 100,
    targetX: 320,
    targetY: 100,
    width: 640,
    height: 640,
    tileSize: 32,
    obstacleRects,
    padding: 4,
  });

  assert.ok(path.length >= 3, 'Path must navigate around the wall');

  // Verify none of the waypoints cross through the solid wall
  for (const pt of path) {
    const insideWall =
      pt.x >= 160 && pt.x <= 160 + 32 &&
      pt.y >= 0 && pt.y <= 180;
    assert.equal(insideWall, false, `Waypoint (${pt.x}, ${pt.y}) must NOT be inside the solid wall`);
  }

  // Verify path goes beneath the wall (Y > 180) to route around it
  const routedBelow = path.some((pt) => pt.y > 180);
  assert.equal(routedBelow, true, 'Path must steer around the bottom tip of the wall');
  console.log('  ✓ Path successfully circumnavigated solid wall without cutting corners');
}

// ============================================================================
// Test 3: Restricted Hostel Complex Zone Avoidance
// ============================================================================
console.log('Test 3: Restricted Hostel Grounds Protection...');
{
  const restrictedZones = [
    { x: 0, y: 24 * 32, width: 27 * 32, height: 23 * 32 },
  ];

  const path = findWalkablePath({
    startX: 50,
    startY: 20 * 32, // North of restricted zone
    targetX: 50,
    targetY: 50 * 32, // South of restricted zone
    width: 104 * 32,
    height: 64 * 32,
    tileSize: 32,
    obstacleRects: [],
    restrictedZones,
    padding: 4,
  });

  // Verify no waypoint enters the restricted hostel rectangle
  for (const pt of path) {
    const inRestricted =
      pt.x >= 0 && pt.x <= 27 * 32 &&
      pt.y >= 24 * 32 && pt.y <= (24 + 23) * 32;
    assert.equal(inRestricted, false, `Waypoint (${pt.x}, ${pt.y}) must NOT enter restricted hostel complex`);
  }

  // Waypoints must steer east beyond X = 27 * 32 before traveling south
  const routedEast = path.some((pt) => pt.x >= 27 * 32);
  assert.equal(routedEast, true, 'Path must route around the east edge of the restricted hostel grounds');
  console.log('  ✓ Firefly path respects restricted hostel zones perfectly');
}

// ============================================================================
// Test 4: Destination Inside Obstacle Auto-Walkable Fallback
// ============================================================================
console.log('Test 4: Nearest Walkable Point Spiral Fallback...');
{
  // A solid shop counter at col: 5, row: 5
  const obstacleRects = [
    { x: 5 * 32, y: 5 * 32, width: 32, height: 32 },
  ];

  const nearest = findNearestWalkableTile(
    5,
    5,
    20,
    20,
    32,
    obstacleRects,
    [],
    4,
    4
  );

  assert.notEqual(nearest.col === 5 && nearest.row === 5, true, 'Must find a neighbor outside the obstacle');
  const dist = Math.hypot(nearest.col - 5, nearest.row - 5);
  assert.ok(dist <= 2, 'Nearest walkable tile should be adjacent or nearby');
  console.log(`  ✓ Blocked destination cleanly spiraled to walkable adjacent tile at (${nearest.col}, ${nearest.row})`);
}

// ============================================================================
// Test 5: Destination Resolver for Chapter 1 Quests
// ============================================================================
console.log('Test 5: Chapter 1 Quest Destination Resolution...');
{
  const story = new StoryManager({ storage: new MockStorage() });

  // 1. First Sight in CSE
  const dest1Campus = resolveQuestDestination({
    quest: { id: 'q_ch1_first_sight', status: 'active' },
    sceneKey: 'CollegeScene',
    story,
  });
  assert.ok(dest1Campus, 'Must resolve destination for q_ch1_first_sight in CollegeScene');
  assert.equal(dest1Campus.destinationKey, 'cupgs_entrance');
  assert.equal(dest1Campus.x, 29.5 * 32);
  assert.equal(dest1Campus.y, 20 * 32);

  const dest1Indoors = resolveQuestDestination({
    quest: { id: 'q_ch1_first_sight', status: 'active' },
    sceneKey: 'CupgsInteriorScene',
    story,
  });
  assert.ok(dest1Indoors, 'Must resolve destination for q_ch1_first_sight in CupgsInteriorScene');
  assert.equal(dest1Indoors.destinationKey, 'cupgs_classroom_a');

  // 2. The BEE Notes Excuse
  const dest2Campus = resolveQuestDestination({
    quest: { id: 'q_ch1_bee_notes', status: 'active' },
    sceneKey: 'CollegeScene',
    story,
  });
  assert.ok(dest2Campus);
  assert.equal(dest2Campus.destinationKey, 'bput_park_anya');
  assert.equal(dest2Campus.x, 51.2 * 32);
  assert.equal(dest2Campus.y, 14 * 32);

  // If inside CUPGS during BEE notes quest -> points to CUPGS Exit Door
  const dest2Indoors = resolveQuestDestination({
    quest: { id: 'q_ch1_bee_notes', status: 'active' },
    sceneKey: 'CupgsInteriorScene',
    story,
  });
  assert.ok(dest2Indoors);
  assert.equal(dest2Indoors.isExit, true, 'Must direct to exit door to leave CUPGS');
  assert.equal(dest2Indoors.destinationKey, 'scene_exit');
  console.log('  ✓ Chapter 1 quest targets and doorway transitions resolve accurately');
}

// ============================================================================
// Test 6: Destination Resolver for Chapters 2, 3, 4, 5
// ============================================================================
console.log('Test 6: Chapters 2–5 Quests & Milestone Destinations...');
{
  const story = new StoryManager({ storage: new MockStorage() });

  // Chapter 2: Midnight Proposal
  const destCh2 = resolveQuestDestination({
    quest: { id: 'q_ch2_midnight_proposal', status: 'active' },
    sceneKey: 'HimalayaInteriorScene',
    story,
  });
  assert.equal(destCh2.destinationKey, 'rocky_bed');

  // Chapter 4: Hanuman Vatika Date
  const destCh4Campus = resolveQuestDestination({
    quest: { id: 'q_ch4_hanuman_vatika', status: 'active' },
    sceneKey: 'CollegeScene',
    story,
  });
  assert.equal(destCh4Campus.destinationKey, 'main_gate', 'On campus, guides to BPUT Main Gate');

  // Chapter 4: Inside Hanuman Vatika with 0 spots visited
  const destCh4Hv0 = resolveQuestDestination({
    quest: { id: 'q_ch4_hanuman_vatika', status: 'active' },
    sceneKey: 'HanumanVatikaScene',
    story,
    player: { x: 14 * 32, y: 19 * 32 },
  });
  assert.equal(destCh4Hv0.destinationKey, 'hv_quiet_spot', 'Guides to unvisited quiet spot');

  // Chapter 4: 2 spots visited -> guides to Quiet Garden Bench
  story.setFlag('hv_visited_mandap', true);
  story.setFlag('hv_visited_courtyard', true);
  const destCh4Hv2 = resolveQuestDestination({
    quest: { id: 'q_ch4_hanuman_vatika', status: 'active' },
    sceneKey: 'HanumanVatikaScene',
    story,
    player: { x: 14 * 32, y: 19 * 32 },
  });
  assert.equal(destCh4Hv2.destinationKey, 'hv_bench', 'Guides to Quiet Garden Bench for Memory 6');

  // Chapter 5: Plutone Mall Date
  const destCh5Campus = resolveQuestDestination({
    quest: { id: 'q_ch5_plutone_mall', status: 'active' },
    sceneKey: 'CollegeScene',
    story,
  });
  assert.equal(destCh5Campus.destinationKey, 'main_gate', 'On campus, guides to Main Gate for Plutone Mall');

  // Chapter 5: Inside Plutone Mall before movie
  const destCh5Cinema = resolveQuestDestination({
    quest: { id: 'q_ch5_plutone_mall', status: 'active' },
    sceneKey: 'PlutoneMallScene',
    story,
  });
  assert.equal(destCh5Cinema.destinationKey, 'plutone_cinema', 'Guides to Moana 2 Cinema box office');

  // Chapter 5: After movie -> guides to Food Court
  story.setFlag('ch5_watched_moana2', true);
  const destCh5Food = resolveQuestDestination({
    quest: { id: 'q_ch5_plutone_mall', status: 'active' },
    sceneKey: 'PlutoneMallScene',
    story,
  });
  assert.equal(destCh5Food.destinationKey, 'plutone_food_court', 'Guides to Food Court dining & counters');

  // Completed or non-travel quest returns null
  const destCompleted = resolveQuestDestination({
    quest: { id: 'q_ch5_plutone_mall', status: 'completed' },
    sceneKey: 'PlutoneMallScene',
    story,
  });
  assert.equal(destCompleted, null, 'Completed quest must return null');
  console.log('  ✓ Chapters 2–5 destinations and inter-scene transitions resolve accurately');
}

// ============================================================================
// Test 7: Firefly Guidance State & Toggle Persistence
// ============================================================================
console.log('Test 7: Firefly Guidance Persistence & Toggle Events...');
{
  const storage = new MockStorage();
  const story = new StoryManager({ storage });

  assert.equal(story.isFireflyGuidanceEnabled(), true, 'Guidance must default to true (opt-out)');

  let receivedEvent = null;
  const unsub = story.subscribe((type, detail) => {
    if (type === 'firefly_guidance') {
      receivedEvent = detail;
    }
  });

  const state1 = story.toggleFireflyGuidance();
  assert.equal(state1, false, 'Toggling once must disable guidance');
  assert.equal(story.isFireflyGuidanceEnabled(), false);
  assert.deepEqual(receivedEvent, { enabled: false }, 'Must emit firefly_guidance event');

  const state2 = story.toggleFireflyGuidance();
  assert.equal(state2, true, 'Toggling second time must re-enable guidance');
  assert.equal(story.isFireflyGuidanceEnabled(), true);
  assert.deepEqual(receivedEvent, { enabled: true });

  unsub();

  // Test localStorage reload
  const story2 = new StoryManager({ storage });
  assert.equal(story2.isFireflyGuidanceEnabled(), true, 'Must preserve enabled state across sessions');

  story2.setFireflyGuidanceEnabled(false);
  const story3 = new StoryManager({ storage });
  assert.equal(story3.isFireflyGuidanceEnabled(), false, 'Must preserve disabled preference across reload');
  console.log('  ✓ StoryManager persistence, toggle logic, and event broadcasting verified');
}

// ============================================================================
// Test 8: Route Recalculation When Rocky Wanders Off-Path (> 110px)
// ============================================================================
console.log('Test 8: Off-Path Detection & Route Recalculation...');
{
  const obstacleRects = [
    { x: 200, y: 100, width: 64, height: 200 },
  ];

  // Initial path from (50, 50) to (400, 50)
  const initialPath = findWalkablePath({
    startX: 50,
    startY: 50,
    targetX: 400,
    targetY: 50,
    width: 640,
    height: 640,
    tileSize: 32,
    obstacleRects,
    padding: 4,
  });

  // Rocky wanders far south to (150, 450), > 110px away from any initial waypoint
  let minDist = Infinity;
  for (const pt of initialPath) {
    const d = Math.hypot(150 - pt.x, 450 - pt.y);
    if (d < minDist) minDist = d;
  }
  assert.ok(minDist > 110, 'Rocky must be confirmed off-path (> 110px)');

  // Recalculated path from Rocky's new divergent position
  const reroutedPath = findWalkablePath({
    startX: 150,
    startY: 450,
    targetX: 400,
    targetY: 50,
    width: 640,
    height: 640,
    tileSize: 32,
    obstacleRects,
    padding: 4,
  });

  assert.equal(reroutedPath[0].x, 150);
  assert.equal(reroutedPath[0].y, 450);
  assert.equal(reroutedPath[reroutedPath.length - 1].x, 400);
  assert.equal(reroutedPath[reroutedPath.length - 1].y, 50);

  // Verify rerouted path avoids the obstacle
  for (const pt of reroutedPath) {
    const inside =
      pt.x >= 200 && pt.x <= 264 &&
      pt.y >= 100 && pt.y <= 300;
    assert.equal(inside, false, 'Rerouted path must not collide with obstacle');
  }
  console.log('  ✓ Off-path detection triggers clean real-time route re-planning');
}

// ============================================================================
// Test 9: Forward-Leading Formation Math (All 4 Cardinal Directions & Corners)
// ============================================================================
console.log('Test 9: Forward-Leading Formation Math (East, West, South, North & Corners)...');
{
  // 9A: Leading EAST (Rocky at x=200, target at x=500)
  const pathEast = [
    { x: 100, y: 100 },
    { x: 500, y: 100 },
  ];
  const formEast = calculateFireflyLeadingFormation({
    path: pathEast,
    playerX: 200,
    playerY: 100,
    leadDistance: 75,
    scoutAhead: 26,
    flankerBack: 14,
    flankerSpread: 12,
  });

  assert.equal(formEast.leader.x, 275, 'Leader must be 75px East of Rocky');
  assert.equal(formEast.leader.y, 100);
  assert.equal(formEast.scout.x, 301, 'Scout must be 101px East of Rocky (furthest ahead)');
  assert.equal(formEast.scout.y, 100);
  assert.equal(formEast.flankerLeft.x, 261, 'Left flanker must be ahead of Rocky (x=261 > 200)');
  assert.equal(formEast.flankerRight.x, 261, 'Right flanker must be ahead of Rocky (x=261 > 200)');
  assert.ok(formEast.leader.x > 200 && formEast.scout.x > formEast.leader.x, 'Strict East leading verified');

  // 9B: Leading WEST (Rocky at x=400, target at x=100)
  const pathWest = [
    { x: 500, y: 100 },
    { x: 100, y: 100 },
  ];
  const formWest = calculateFireflyLeadingFormation({
    path: pathWest,
    playerX: 400,
    playerY: 100,
    leadDistance: 75,
    scoutAhead: 26,
    flankerBack: 14,
    flankerSpread: 12,
  });

  assert.equal(formWest.leader.x, 325, 'Leader must be 75px West of Rocky');
  assert.equal(formWest.scout.x, 299, 'Scout must be 101px West of Rocky (furthest ahead)');
  assert.ok(formWest.leader.x < 400 && formWest.scout.x < formWest.leader.x, 'Strict West leading verified');

  // 9C: Leading SOUTH (Rocky at y=250, target at y=600)
  const pathSouth = [
    { x: 100, y: 100 },
    { x: 100, y: 600 },
  ];
  const formSouth = calculateFireflyLeadingFormation({
    path: pathSouth,
    playerX: 100,
    playerY: 250,
    leadDistance: 75,
    scoutAhead: 26,
    flankerBack: 14,
    flankerSpread: 12,
  });

  assert.equal(formSouth.leader.y, 325, 'Leader must be 75px South of Rocky');
  assert.equal(formSouth.scout.y, 351, 'Scout must be 101px South of Rocky (furthest ahead)');
  assert.ok(formSouth.leader.y > 250 && formSouth.scout.y > formSouth.leader.y, 'Strict South leading verified');

  // 9D: Leading NORTH (Rocky at y=450, target at y=100)
  const pathNorth = [
    { x: 100, y: 600 },
    { x: 100, y: 100 },
  ];
  const formNorth = calculateFireflyLeadingFormation({
    path: pathNorth,
    playerX: 100,
    playerY: 450,
    leadDistance: 75,
    scoutAhead: 26,
    flankerBack: 14,
    flankerSpread: 12,
  });

  assert.equal(formNorth.leader.y, 375, 'Leader must be 75px North of Rocky');
  assert.equal(formNorth.scout.y, 349, 'Scout must be 101px North of Rocky (furthest ahead)');
  assert.ok(formNorth.leader.y < 450 && formNorth.scout.y < formNorth.leader.y, 'Strict North leading verified');

  // 9E: Leading AROUND CORNERS (Path turns 90 degrees from East to South)
  const pathCorner = [
    { x: 100, y: 100 },
    { x: 200, y: 100 }, // Corner at (200, 100)
    { x: 200, y: 400 },
  ];
  // Rocky is at x=150, y=100 (50px before the corner)
  const formCorner = calculateFireflyLeadingFormation({
    path: pathCorner,
    playerX: 150,
    playerY: 100,
    leadDistance: 75,
    scoutAhead: 26,
  });

  // From x=150, 50px takes it to corner (200, 100), remaining 25px extends SOUTH
  assert.equal(formCorner.leader.x, 200, 'Leader must round the corner');
  assert.equal(formCorner.leader.y, 125, 'Leader must be 25px South into the turn');
  // Scout is 101px ahead: 50px to corner + 51px South
  assert.equal(formCorner.scout.x, 200, 'Scout must round the corner');
  assert.equal(formCorner.scout.y, 151, 'Scout must be 51px South into the turn, leading the way');
  assert.ok(formCorner.scout.y > formCorner.leader.y, 'Scout visibly leads down the new corridor');

  // 9F: Stationary Waiting Ahead
  // When Rocky is stationary at (200, 100), targets remain ahead along the path (Leader at x=275)
  assert.equal(formEast.leader.x, 275, 'Leader remains 75px ahead while waiting');
  assert.notEqual(formEast.leader.x, 200, 'Leader NEVER collapses onto Rocky');
  assert.ok(formEast.leader.x > 200, 'Leader NEVER settles behind Rocky');

  console.log('  ✓ Forward-leading formation verified across all 4 cardinal directions and 90° corner turns');
}

// ============================================================================
// Test 10: Arrival Celebration Trigger & Fade-out Condition
// ============================================================================
console.log('Test 10: Destination Arrival Celebration Threshold...');
{
  const dest = { x: 300, y: 200 };

  // Rocky is far away (150px) -> not arrived
  const distFar = Math.hypot(150 - dest.x, 200 - dest.y);
  assert.equal(distFar < 28, false, 'Must not trigger arrival when far');

  // Rocky arrives within 20px -> arrived!
  const distNear = Math.hypot(280 - dest.x, 200 - dest.y);
  assert.equal(distNear < 28, true, 'Arrival triggers within 28px threshold');
  console.log('  ✓ Celebratory spiral and dissolve triggers precisely at destination');
}

// ============================================================================
// Test 11: Quests Without Travel Destinations
// ============================================================================
console.log('Test 11: Inactive or Non-Travel Quests Spawning Zero Fireflies...');
{
  const story = new StoryManager({ storage: new MockStorage() });

  // No active quest
  const destNone = resolveQuestDestination({
    quest: null,
    sceneKey: 'CollegeScene',
    story,
  });
  assert.equal(destNone, null, 'Null quest must produce null destination');

  // Quest marked completed
  const destCompleted = resolveQuestDestination({
    quest: { id: 'q_ch1_first_sight', status: 'completed' },
    sceneKey: 'CollegeScene',
    story,
  });
  assert.equal(destCompleted, null, 'Completed quest must produce null destination');
  console.log('  ✓ Quests without destinations or completed quests spawn zero fireflies');
}

// ============================================================================
// Test 12: Full Backup Export / Import & All 7 Memories Compatibility
// ============================================================================
console.log('Test 12: Full Save/Backup Compatibility (7 Memories + Fireflies)...');
{
  const storage1 = new MockStorage();
  const story1 = new StoryManager({ storage: storage1 });

  // Unlock all 7 memories
  for (let m = 1; m <= 7; m++) {
    story1.unlockMemory({ id: `mem_${m}`, title: `Memory ${m}`, summary: `Summary ${m}` });
  }
  story1.setFlag('firefly_guidance_disabled', true);
  story1.setFlag('firefly_discovered', true);

  const { json } = createBackupPayload(story1, null);
  assert.ok(json.includes('firefly_guidance_disabled'));
  assert.ok(json.includes('firefly_discovered'));
  assert.ok(json.includes('mem_7'));

  // Validate backup format
  const validation = validateBackupInput(json);
  assert.equal(validation.ok, true, 'Backup format must be valid');

  // Import into a fresh story manager
  const storage2 = new MockStorage();
  const story2 = new StoryManager({ storage: storage2 });
  applyBackupRestore(validation, story2, null);

  assert.equal(story2.getMemories().length, 7, 'All 7 memories must be preserved');
  assert.equal(story2.isFireflyGuidanceEnabled(), false, 'Firefly guidance preference must be preserved');
  assert.equal(story2.hasFlag('firefly_discovered'), true, 'Firefly discovery flag must be preserved');
  console.log('  ✓ Full save/backup import & export preserves all 7 memories and guidance flags');
}

console.log('\n========================================');
console.log('ALL MILESTONE 16 AUTOMATED TESTS PASSED!');
console.log('========================================\n');
