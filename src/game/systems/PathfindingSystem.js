/**
 * PathfindingSystem.js
 *
 * Lightweight, high-performance grid-based A* pathfinder and line-of-sight
 * path smoother for the Magical Firefly Navigation System in Our Little World.
 *
 * Features:
 * - Computes the shortest walkable path on any 2D tile map respecting obstacle rects
 *   and restricted zones (e.g., hostel grounds).
 * - Avoids corner-cutting through solid buildings by requiring both adjacent
 *   orthogonal cells to be walkable before permitting diagonal traversal.
 * - Handles destinations inside or bordering obstacles by spiraling to the nearest
 *   walkable neighbor.
 * - Applies line-of-sight raycast path smoothing so fireflies glide naturally
 *   along straight roads and round corners smoothly rather than zig-zagging.
 * - 100% pure JS math; fully testable in Node.js without Phaser or DOM.
 */

class BinaryHeap {
  constructor(scoreFunction) {
    this.content = [];
    this.scoreFunction = scoreFunction;
  }

  push(element) {
    this.content.push(element);
    this.sinkDown(this.content.length - 1);
  }

  pop() {
    const result = this.content[0];
    const end = this.content.pop();
    if (this.content.length > 0) {
      this.content[0] = end;
      this.bubbleUp(0);
    }
    return result;
  }

  size() {
    return this.content.length;
  }

  sinkDown(n) {
    const element = this.content[n];
    while (n > 0) {
      const parentN = ((n + 1) >> 1) - 1;
      const parent = this.content[parentN];
      if (this.scoreFunction(element) < this.scoreFunction(parent)) {
        this.content[parentN] = element;
        this.content[n] = parent;
        n = parentN;
      } else {
        break;
      }
    }
  }

  bubbleUp(n) {
    const length = this.content.length;
    const element = this.content[n];
    const elemScore = this.scoreFunction(element);

    while (true) {
      const child2N = (n + 1) << 1;
      const child1N = child2N - 1;
      let swap = null;
      let child1Score;

      if (child1N < length) {
        const child1 = this.content[child1N];
        child1Score = this.scoreFunction(child1);
        if (child1Score < elemScore) {
          swap = child1N;
        }
      }

      if (child2N < length) {
        const child2 = this.content[child2N];
        const child2Score = this.scoreFunction(child2);
        if (child2Score < (swap === null ? elemScore : child1Score)) {
          swap = child2N;
        }
      }

      if (swap !== null) {
        this.content[n] = this.content[swap];
        this.content[swap] = element;
        n = swap;
      } else {
        break;
      }
    }
  }
}

/**
 * Checks whether a given bounding box intersects any obstacle rect or restricted zone.
 */
export function isBoxBlocked({
  minX,
  minY,
  maxX,
  maxY,
  obstacleRects = [],
  restrictedZones = [],
  padding = 4,
}) {
  for (let i = 0; i < obstacleRects.length; i++) {
    const r = obstacleRects[i];
    if (
      maxX > r.x - padding &&
      minX < r.x + r.width + padding &&
      maxY > r.y - padding &&
      minY < r.y + r.height + padding
    ) {
      return true;
    }
  }

  for (let i = 0; i < restrictedZones.length; i++) {
    const z = restrictedZones[i];
    if (
      maxX > z.x &&
      minX < z.x + z.width &&
      maxY > z.y &&
      minY < z.y + z.height
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Checks whether a point (x, y) is blocked.
 */
export function isPointBlocked(x, y, obstacleRects = [], restrictedZones = [], padding = 4) {
  return isBoxBlocked({
    minX: x - 2,
    minY: y - 2,
    maxX: x + 2,
    maxY: y + 2,
    obstacleRects,
    restrictedZones,
    padding,
  });
}

/**
 * Checks whether a tile cell (col, row) is blocked on a grid.
 */
export function isTileBlocked(
  col,
  row,
  cols,
  rows,
  tileSize,
  obstacleRects = [],
  restrictedZones = [],
  padding = 4
) {
  if (col < 0 || col >= cols || row < 0 || row >= rows) return true;

  const pad = Math.min(tileSize * 0.35, Math.max(2, padding));
  const minX = col * tileSize + pad;
  const minY = row * tileSize + pad;
  const maxX = (col + 1) * tileSize - pad;
  const maxY = (row + 1) * tileSize - pad;

  return isBoxBlocked({
    minX,
    minY,
    maxX,
    maxY,
    obstacleRects,
    restrictedZones,
    padding: 0,
  });
}

/**
 * Finds the nearest walkable grid cell if the requested cell is blocked.
 */
export function findNearestWalkableTile(
  targetCol,
  targetRow,
  cols,
  rows,
  tileSize,
  obstacleRects,
  restrictedZones,
  padding,
  maxRadius = 6
) {
  if (!isTileBlocked(targetCol, targetRow, cols, rows, tileSize, obstacleRects, restrictedZones, padding)) {
    return { col: targetCol, row: targetRow };
  }

  for (let r = 1; r <= maxRadius; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const c = targetCol + dx;
        const ro = targetRow + dy;
        if (!isTileBlocked(c, ro, cols, rows, tileSize, obstacleRects, restrictedZones, padding)) {
          return { col: c, row: ro };
        }
      }
    }
  }

  return { col: targetCol, row: targetRow };
}

/**
 * Checks if a straight line from (x0, y0) to (x1, y1) has an unobstructed line of sight.
 */
export function isLineOfSightClear(
  x0,
  y0,
  x1,
  y1,
  obstacleRects,
  restrictedZones,
  padding,
  stepSize = 16
) {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  if (dist < stepSize) {
    return !isPointBlocked(x1, y1, obstacleRects, restrictedZones, padding);
  }

  const steps = Math.ceil(dist / stepSize);
  const dx = (x1 - x0) / steps;
  const dy = (y1 - y0) / steps;

  for (let i = 1; i < steps; i++) {
    const px = x0 + dx * i;
    const py = y0 + dy * i;
    if (isPointBlocked(px, py, obstacleRects, restrictedZones, padding)) {
      return false;
    }
  }

  return !isPointBlocked(x1, y1, obstacleRects, restrictedZones, padding);
}

/**
 * Post-processes a raw A* waypoint list using line-of-sight smoothing.
 */
export function smoothPath(
  rawPath,
  obstacleRects = [],
  restrictedZones = [],
  padding = 4,
  stepSize = 16
) {
  if (!rawPath || rawPath.length <= 2) return rawPath || [];

  const smoothed = [rawPath[0]];
  let currentIdx = 0;

  while (currentIdx < rawPath.length - 1) {
    let furthestVisible = currentIdx + 1;

    for (let testIdx = rawPath.length - 1; testIdx > currentIdx + 1; testIdx--) {
      const pCurrent = rawPath[currentIdx];
      const pTest = rawPath[testIdx];

      if (isLineOfSightClear(pCurrent.x, pCurrent.y, pTest.x, pTest.y, obstacleRects, restrictedZones, padding, stepSize)) {
        furthestVisible = testIdx;
        break;
      }
    }

    smoothed.push(rawPath[furthestVisible]);
    currentIdx = furthestVisible;
  }

  return smoothed;
}

/**
 * Main pathfinder function. Computes a walkable, smoothed path between two world positions.
 *
 * @param {object} options
 * @param {number} options.startX - World X of start point
 * @param {number} options.startY - World Y of start point
 * @param {number} options.targetX - World X of target point
 * @param {number} options.targetY - World Y of target point
 * @param {number} options.width - Total map width in pixels
 * @param {number} options.height - Total map height in pixels
 * @param {number} [options.tileSize=32] - Tile size in pixels
 * @param {Array<object>} [options.obstacleRects=[]] - Solid obstacle boxes
 * @param {Array<object>} [options.restrictedZones=[]] - Restricted areas
 * @param {number} [options.padding=4] - Obstacle collision margin
 * @returns {Array<{x: number, y: number}>} Array of world coordinates along the path
 */
export function findWalkablePath({
  startX,
  startY,
  targetX,
  targetY,
  width,
  height,
  tileSize = 32,
  obstacleRects = [],
  restrictedZones = [],
  padding = 4,
}) {
  const cols = Math.ceil(width / tileSize);
  const rows = Math.ceil(height / tileSize);

  const rawStartCol = Math.min(cols - 1, Math.max(0, Math.floor(startX / tileSize)));
  const rawStartRow = Math.min(rows - 1, Math.max(0, Math.floor(startY / tileSize)));
  const rawEndCol = Math.min(cols - 1, Math.max(0, Math.floor(targetX / tileSize)));
  const rawEndRow = Math.min(rows - 1, Math.max(0, Math.floor(targetY / tileSize)));

  const startTile = findNearestWalkableTile(
    rawStartCol,
    rawStartRow,
    cols,
    rows,
    tileSize,
    obstacleRects,
    restrictedZones,
    padding
  );

  const endTile = findNearestWalkableTile(
    rawEndCol,
    rawEndRow,
    cols,
    rows,
    tileSize,
    obstacleRects,
    restrictedZones,
    padding
  );

  // If start and end are on the same tile, line of sight is straightforward
  if (startTile.col === endTile.col && startTile.row === endTile.row) {
    return [
      { x: startX, y: startY },
      { x: targetX, y: targetY },
    ];
  }

  const toIndex = (c, r) => r * cols + c;
  const startIdx = toIndex(startTile.col, startTile.row);
  const endIdx = toIndex(endTile.col, endTile.row);

  const gScore = new Float32Array(cols * rows);
  gScore.fill(Infinity);
  gScore[startIdx] = 0;

  const fScore = new Float32Array(cols * rows);
  fScore.fill(Infinity);

  const heuristic = (c, r) => Math.hypot(c - endTile.col, r - endTile.row);
  fScore[startIdx] = heuristic(startTile.col, startTile.row);

  const cameFrom = new Int32Array(cols * rows);
  cameFrom.fill(-1);

  const closedSet = new Uint8Array(cols * rows);

  const heap = new BinaryHeap((idx) => fScore[idx]);
  heap.push(startIdx);

  const directions = [
    { dc: 0, dr: -1, cost: 1.0 },  // N
    { dc: 0, dr: 1, cost: 1.0 },   // S
    { dc: -1, dr: 0, cost: 1.0 },  // W
    { dc: 1, dr: 0, cost: 1.0 },   // E
    { dc: -1, dr: -1, cost: 1.414, d1: { dc: 0, dr: -1 }, d2: { dc: -1, dr: 0 } }, // NW
    { dc: 1, dr: -1, cost: 1.414, d1: { dc: 0, dr: -1 }, d2: { dc: 1, dr: 0 } },  // NE
    { dc: -1, dr: 1, cost: 1.414, d1: { dc: 0, dr: 1 }, d2: { dc: -1, dr: 0 } },   // SW
    { dc: 1, dr: 1, cost: 1.414, d1: { dc: 0, dr: 1 }, d2: { dc: 1, dr: 0 } },    // SE
  ];

  let reached = false;

  while (heap.size() > 0) {
    const currentIdx = heap.pop();

    if (currentIdx === endIdx) {
      reached = true;
      break;
    }

    if (closedSet[currentIdx]) continue;
    closedSet[currentIdx] = 1;

    const currCol = currentIdx % cols;
    const currRow = Math.floor(currentIdx / cols);
    const currG = gScore[currentIdx];

    for (let i = 0; i < directions.length; i++) {
      const dir = directions[i];
      const nc = currCol + dir.dc;
      const nr = currRow + dir.dr;

      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;

      const nIdx = toIndex(nc, nr);
      if (closedSet[nIdx]) continue;

      // Diagonal traversal requires both orthogonal flanking cells to be walkable
      if (dir.d1 && dir.d2) {
        if (
          isTileBlocked(currCol + dir.d1.dc, currRow + dir.d1.dr, cols, rows, tileSize, obstacleRects, restrictedZones, padding) ||
          isTileBlocked(currCol + dir.d2.dc, currRow + dir.d2.dr, cols, rows, tileSize, obstacleRects, restrictedZones, padding)
        ) {
          continue;
        }
      }

      if (isTileBlocked(nc, nr, cols, rows, tileSize, obstacleRects, restrictedZones, padding)) {
        continue;
      }

      const tentativeG = currG + dir.cost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = currentIdx;
        gScore[nIdx] = tentativeG;
        // Tie breaker factor (1.0005) encourages straight lines towards destination
        fScore[nIdx] = tentativeG + heuristic(nc, nr) * 1.0005;
        heap.push(nIdx);
      }
    }
  }

  if (!reached) {
    // If exact target wasn't reached, try to return path to the closest explored node
    let bestIdx = -1;
    let minH = Infinity;
    for (let idx = 0; idx < closedSet.length; idx++) {
      if (closedSet[idx]) {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        const h = heuristic(c, r);
        if (h < minH) {
          minH = h;
          bestIdx = idx;
        }
      }
    }
    if (bestIdx !== -1 && bestIdx !== startIdx) {
      reached = true;
      // Reconstruct to best reachable tile
      return buildAndSmoothPath(bestIdx, cameFrom, cols, tileSize, startX, startY, targetX, targetY, obstacleRects, restrictedZones, padding);
    }
    return [
      { x: startX, y: startY },
      { x: targetX, y: targetY },
    ];
  }

  return buildAndSmoothPath(endIdx, cameFrom, cols, tileSize, startX, startY, targetX, targetY, obstacleRects, restrictedZones, padding);
}

function buildAndSmoothPath(
  endIdx,
  cameFrom,
  cols,
  tileSize,
  startX,
  startY,
  targetX,
  targetY,
  obstacleRects,
  restrictedZones,
  padding
) {
  const rawPath = [];
  let curr = endIdx;

  while (curr !== -1) {
    const c = curr % cols;
    const r = Math.floor(curr / cols);
    rawPath.push({
      x: c * tileSize + tileSize / 2,
      y: r * tileSize + tileSize / 2,
    });
    curr = cameFrom[curr];
  }

  rawPath.reverse();

  // Replace endpoints with exact world coordinates
  if (rawPath.length > 0) {
    rawPath[0] = { x: startX, y: startY };
    rawPath[rawPath.length - 1] = { x: targetX, y: targetY };
  }

  return smoothPath(rawPath, obstacleRects, restrictedZones, padding, tileSize / 2);
}

/**
 * Projects a point (px, py) onto a polyline path.
 * Returns:
 * {
 *   segIndex: number,      // Segment index i in [0, path.length - 2]
 *   t: number,             // Fractional projection along segment [0, 1]
 *   point: { x, y },       // World position of the projected point
 *   tangent: { x, y },     // Unit forward vector along this segment
 *   normal: { x, y },      // Leftward unit normal vector (-tangent.y, tangent.x)
 *   distance: number,      // Distance from (px, py) to the projected point
 * }
 */
export function findProjectedPointOnPath(path, px, py) {
  if (!path || path.length === 0) return null;
  if (path.length === 1) {
    return {
      segIndex: 0,
      t: 0,
      point: { x: path[0].x, y: path[0].y },
      tangent: { x: 1, y: 0 },
      normal: { x: 0, y: 1 },
      distance: Math.hypot(px - path[0].x, py - path[0].y),
    };
  }

  let bestDist = Infinity;
  let bestSegIndex = 0;
  let bestT = 0;
  let bestPoint = { x: path[0].x, y: path[0].y };
  let bestTangent = { x: 1, y: 0 };

  for (let i = 0; i < path.length - 1; i++) {
    const A = path[i];
    const B = path[i + 1];
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const lenSq = dx * dx + dy * dy;

    if (lenSq < 0.0001) continue;

    const len = Math.sqrt(lenSq);
    const t = Math.max(0, Math.min(1, ((px - A.x) * dx + (py - A.y) * dy) / lenSq));
    const projX = A.x + t * dx;
    const projY = A.y + t * dy;
    const dist = Math.hypot(px - projX, py - projY);

    // If distances are close (within 2px), prefer further along the route (higher i or higher t)
    // so we don't pick a segment Rocky has already passed
    if (dist < bestDist - 0.5 || (Math.abs(dist - bestDist) <= 0.5 && (i > bestSegIndex || (i === bestSegIndex && t > bestT)))) {
      bestDist = dist;
      bestSegIndex = i;
      bestT = t;
      bestPoint = { x: projX, y: projY };
      bestTangent = { x: dx / len, y: dy / len };
    }
  }

  return {
    segIndex: bestSegIndex,
    t: bestT,
    point: bestPoint,
    tangent: bestTangent,
    normal: { x: -bestTangent.y, y: bestTangent.x },
    distance: bestDist,
  };
}

/**
 * Advances a specified distance along a polyline path from a starting segment and point.
 * Accurately navigates around corners and returns the target position, forward tangent, and normal.
 */
export function advanceAlongPath(path, startSegIdx, startPt, advanceDist) {
  if (!path || path.length === 0) return null;
  if (path.length === 1) {
    return {
      x: path[0].x,
      y: path[0].y,
      tangentX: 1,
      tangentY: 0,
      normalX: 0,
      normalY: 1,
      segIndex: 0,
    };
  }

  let currX = startPt.x;
  let currY = startPt.y;
  let distRemaining = Math.max(0, advanceDist);
  let segIdx = Math.max(0, Math.min(startSegIdx, path.length - 2));
  let lastTangentX = 1;
  let lastTangentY = 0;

  while (segIdx < path.length - 1) {
    const nextPt = path[segIdx + 1];
    const dx = nextPt.x - currX;
    const dy = nextPt.y - currY;
    const segLen = Math.hypot(dx, dy);

    if (segLen > 0.0001) {
      lastTangentX = dx / segLen;
      lastTangentY = dy / segLen;

      if (distRemaining <= segLen) {
        const ratio = distRemaining / segLen;
        return {
          x: currX + dx * ratio,
          y: currY + dy * ratio,
          tangentX: lastTangentX,
          tangentY: lastTangentY,
          normalX: -lastTangentY,
          normalY: lastTangentX,
          segIndex: segIdx,
        };
      }

      distRemaining -= segLen;
    }

    segIdx++;
    if (segIdx < path.length - 1) {
      currX = path[segIdx].x;
      currY = path[segIdx].y;
    } else {
      // Reached the final destination endpoint of the path
      const destPt = path[path.length - 1];
      return {
        x: destPt.x,
        y: destPt.y,
        tangentX: lastTangentX,
        tangentY: lastTangentY,
        normalX: -lastTangentY,
        normalY: lastTangentX,
        segIndex: path.length - 2,
      };
    }
  }

  const endPt = path[path.length - 1];
  return {
    x: endPt.x,
    y: endPt.y,
    tangentX: lastTangentX,
    tangentY: lastTangentY,
    normalX: -lastTangentY,
    normalY: lastTangentX,
    segIndex: path.length - 2,
  };
}

/**
 * Calculates lead target position, tangent, and formation targets for the firefly cluster.
 * Ensures the leader stays strictly ahead of Rocky along the route direction,
 * and the scout is positioned furthest ahead to guide turns.
 */
export function calculateFireflyLeadingFormation({
  path,
  playerX,
  playerY,
  leadDistance = 75,
  scoutAhead = 24,
  flankerBack = 13,
  flankerSpread = 11,
}) {
  if (!path || path.length === 0) return null;

  const proj = findProjectedPointOnPath(path, playerX, playerY);
  if (!proj) return null;

  // 1. Leader target: strictly leadDistance ahead of player's projection along path
  const leaderTarget = advanceAlongPath(path, proj.segIndex, proj.point, leadDistance);

  // 2. Scout target: advances further ahead along the path (leadDistance + scoutAhead)
  // This allows the scout to lead around corners first!
  const scoutTarget = advanceAlongPath(path, proj.segIndex, proj.point, leadDistance + scoutAhead);

  // 3. Flankers: positioned slightly behind leader along leader's tangent, spread to left and right
  const flX = leaderTarget.x - leaderTarget.tangentX * flankerBack + leaderTarget.normalX * flankerSpread;
  const flY = leaderTarget.y - leaderTarget.tangentY * flankerBack + leaderTarget.normalY * flankerSpread;

  const frX = leaderTarget.x - leaderTarget.tangentX * flankerBack - leaderTarget.normalX * flankerSpread;
  const frY = leaderTarget.y - leaderTarget.tangentY * flankerBack - leaderTarget.normalY * flankerSpread;

  return {
    projection: proj,
    leader: leaderTarget,
    scout: scoutTarget,
    flankerLeft: { x: flX, y: flY },
    flankerRight: { x: frX, y: frY },
    forwardTangent: { x: leaderTarget.tangentX, y: leaderTarget.tangentY },
  };
}

