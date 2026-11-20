/**
 * FollowPathAI.js
 * Lightweight, pure-logic-backed follow-path AI allowing Anya to walk peacefully
 * with Rocky across BPUT Campus (BPUT Park, CUPGS, BPUT Canteen) and Hanuman Vatika.
 *
 * Guarantees:
 * - Comfortable trailing distance (never crowds or pushes Rocky).
 * - Breadcrumb trail follows Rocky around corners and furniture cleanly.
 * - Strictly avoids restricted zones (e.g., Ganga Hall & Himalaya Hall hostel complex)
 *   and solid obstacles/buildings via Arcade Physics + slide steering.
 * - Pure math helpers exported for direct Node.js unit testing.
 */

const TILE_SIZE = 32;

/**
 * Restricted outdoor campus zones Anya must never enter while walking together
 * (covers Ganga Hall, Himalaya Hall, and their perimeter road).
 */
export const BPUT_RESTRICTED_FOLLOW_ZONES = [
  {
    id: 'hostel_complex',
    x: 0,
    y: 24 * TILE_SIZE,
    width: 27 * TILE_SIZE,
    height: 23 * TILE_SIZE,
  },
];

/**
 * Returns true if point (x, y) falls inside any restricted rectangle.
 */
export function isPointInRestrictedZones(x, y, restrictedZones = []) {
  for (const z of restrictedZones) {
    if (x >= z.x && x <= z.x + z.width && y >= z.y && y <= z.y + z.height) {
      return true;
    }
  }
  return false;
}

/**
 * Returns true if point (x, y) overlaps any solid obstacle rectangle (padded by margin).
 */
export function isPointInObstacles(x, y, obstacles = [], margin = 8) {
  for (const o of obstacles) {
    if (
      x >= o.x - margin &&
      x <= o.x + o.width + margin &&
      y >= o.y - margin &&
      y <= o.y + o.height + margin
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Pure steering step calculation for FollowPathAI.
 * Computes desired velocity vector { vx, vy, direction, moving, pausedAtBoundary }.
 */
export function computeFollowStep({
  followerX,
  followerY,
  targetX,
  targetY,
  playerX,
  playerY,
  speed = 144,
  minFollowDistance = 38,
  restrictedZones = [],
  obstacles = [],
  blocked = null,
}) {
  const distToPlayer = Math.hypot(playerX - followerX, playerY - followerY);

  // Stop comfortably once close enough to Rocky
  if (distToPlayer <= minFollowDistance) {
    return { vx: 0, vy: 0, direction: null, moving: false, pausedAtBoundary: false };
  }

  // If the target waypoint enters a restricted hostel zone, pause respectfully outside
  if (isPointInRestrictedZones(targetX, targetY, restrictedZones)) {
    return { vx: 0, vy: 0, direction: null, moving: false, pausedAtBoundary: true };
  }

  const dx = targetX - followerX;
  const dy = targetY - followerY;
  const dist = Math.hypot(dx, dy);

  if (dist < 4) {
    return { vx: 0, vy: 0, direction: null, moving: false, pausedAtBoundary: false };
  }

  let vx = (dx / dist) * speed;
  let vy = (dy / dist) * speed;

  // Check next small lookahead step against restricted zones or static obstacle rects
  const lookAheadSec = 0.14;
  const nextX = followerX + vx * lookAheadSec;
  const nextY = followerY + vy * lookAheadSec;

  if (isPointInRestrictedZones(nextX, nextY, restrictedZones)) {
    return { vx: 0, vy: 0, direction: null, moving: false, pausedAtBoundary: true };
  }

  // Axis-separated obstacle sliding when Arcade body reports blocked or lookahead hits obstacle
  const hitBoth = isPointInObstacles(nextX, nextY, obstacles, 10);
  const hitX = (blocked && ((vx > 0 && blocked.right) || (vx < 0 && blocked.left))) ||
    (hitBoth && isPointInObstacles(nextX, followerY, obstacles, 10));
  const hitY = (blocked && ((vy > 0 && blocked.down) || (vy < 0 && blocked.up))) ||
    (hitBoth && isPointInObstacles(followerX, nextY, obstacles, 10));

  if (hitX && !hitY) {
    vx = 0;
    vy = (dy >= 0 ? 1 : -1) * speed * 0.9;
  } else if (hitY && !hitX) {
    vy = 0;
    vx = (dx >= 0 ? 1 : -1) * speed * 0.9;
  } else if (hitX && hitY) {
    return { vx: 0, vy: 0, direction: null, moving: false, pausedAtBoundary: false };
  }

  const direction =
    Math.abs(vx) > Math.abs(vy)
      ? vx < 0
        ? 'left'
        : 'right'
      : vy < 0
        ? 'up'
        : 'down';

  return { vx, vy, direction, moving: true, pausedAtBoundary: false };
}

/**
 * Stateful FollowPathAI controller attached to Anya in scenes where walk-together is active.
 */
export default class FollowPathAI {
  /**
   * @param {object} follower - Anya NPC entity
   * @param {object} target - Rocky Player entity
   * @param {object} [options]
   */
  constructor(follower, target, options = {}) {
    this.follower = follower;
    this.target = target;
    this.speed = options.speed || 144;
    this.minFollowDistance = options.minFollowDistance || 38;
    this.waypointSpacing = options.waypointSpacing || 14;
    this.maxWaypoints = options.maxWaypoints || 48;
    this.restrictedZones = options.restrictedZones || [];
    this.obstacles = options.obstacles || [];
    this.enabled = options.enabled !== false;

    this.waypoints = [];
    this.lastRecordedX = target ? target.x : 0;
    this.lastRecordedY = target ? target.y : 0;
    this.pausedAtBoundary = false;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.stopFollower();
      this.waypoints = [];
    } else if (this.target) {
      this.lastRecordedX = this.target.x;
      this.lastRecordedY = this.target.y;
    }
  }

  stopFollower() {
    if (!this.follower) return;
    if (this.follower.body) {
      this.follower.body.setVelocity(0, 0);
    }
    if (typeof this.follower.play === 'function' && this.follower.animPrefix) {
      this.follower.play(`${this.follower.animPrefix}-idle-${this.follower.facingDirection || 'down'}`, true);
    }
  }

  recordTargetBreadcrumb() {
    if (!this.target) return;
    const { x, y } = this.target;
    if (isPointInRestrictedZones(x, y, this.restrictedZones)) {
      return;
    }
    const distFromLast = Math.hypot(x - this.lastRecordedX, y - this.lastRecordedY);
    if (distFromLast >= this.waypointSpacing) {
      this.waypoints.push({ x, y });
      if (this.waypoints.length > this.maxWaypoints) {
        this.waypoints.shift();
      }
      this.lastRecordedX = x;
      this.lastRecordedY = y;
    }
  }

  update() {
    if (!this.enabled || !this.follower || !this.target) return;
    if (this.follower.isTalking || this.target.isFrozen) {
      this.stopFollower();
      return;
    }

    this.recordTargetBreadcrumb();

    // Pop breadcrumbs we've already reached
    while (
      this.waypoints.length > 0 &&
      Math.hypot(this.waypoints[0].x - this.follower.x, this.waypoints[0].y - this.follower.y) < 14
    ) {
      this.waypoints.shift();
    }

    const nextTarget = this.waypoints.length > 0
      ? this.waypoints[0]
      : { x: this.target.x, y: this.target.y };

    const step = computeFollowStep({
      followerX: this.follower.x,
      followerY: this.follower.y,
      targetX: nextTarget.x,
      targetY: nextTarget.y,
      playerX: this.target.x,
      playerY: this.target.y,
      speed: this.speed,
      minFollowDistance: this.minFollowDistance,
      restrictedZones: this.restrictedZones,
      obstacles: this.obstacles,
      blocked: this.follower.body?.blocked || null,
    });

    this.pausedAtBoundary = step.pausedAtBoundary;

    if (!step.moving) {
      this.stopFollower();
      return;
    }

    if (this.follower.body) {
      this.follower.body.setVelocity(step.vx, step.vy);
    }
    if (step.direction) {
      this.follower.facingDirection = step.direction;
      if (typeof this.follower.play === 'function' && this.follower.animPrefix) {
        this.follower.play(`${this.follower.animPrefix}-walk-${step.direction}`, true);
      }
    }
  }
}
