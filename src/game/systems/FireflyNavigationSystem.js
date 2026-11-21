/**
 * FireflyNavigationSystem.js
 *
 * Implements Milestone 16: Magical Firefly Quest Navigation System ✨
 *
 * Living, whimsical glowing companions that guide Rocky towards his active quest destination:
 * - Warm golden-yellow glowing cores with soft amber halo illumination.
 * - Tiny animated fluttering wings and gentle floating/bobbing physics.
 * - Subtle, fading golden sparkle particle trails.
 * - Navigates along calculated walkable paths respecting buildings, walls, and restricted hostel zones.
 * - Patient waiting: if Rocky stops or falls behind, the fireflies hover and wait.
 * - Gentle guidance: if Rocky wanders off the route, a scout firefly swoops back to guide him.
 * - Graceful arrival celebration: spirals lovingly around the destination before dissolving softly.
 * - Toggleable on/off via [G] hotkey and on-screen HUD button.
 * - Scales seamlessly across camera zoom levels.
 */

import { findWalkablePath, calculateFireflyLeadingFormation } from './PathfindingSystem.js';
import { resolveQuestDestination } from './QuestDestinationResolver.js';
import storyManager from './StoryManager.js';
import audioSystem from './AudioSystem.js';
import { BPUT_RESTRICTED_FOLLOW_ZONES } from './FollowPathAI.js';

export default class FireflyNavigationSystem {
  /**
   * @param {Phaser.Scene} scene
   * @param {Phaser.GameObjects.Sprite|object} player
   * @param {object} map - Map instance with obstacleRects, width/height, etc.
   * @param {object} [options={}]
   */
  constructor(scene, player, map, options = {}) {
    this.scene = scene;
    this.player = player;
    this.map = map;
    this.story = options.story || storyManager;
    this.audio = options.audio || audioSystem;

    this.sceneKey = scene.scene.key;
    this.enabled = this.story.isFireflyGuidanceEnabled ? this.story.isFireflyGuidanceEnabled() : true;

    // Graphics object rendered at depth 150 (above characters & scenery, below screen HUD)
    this.graphics = scene.add.graphics().setDepth(150);

    // Navigation & path state
    this.activeDestination = null;
    this.path = [];
    this.pathIndex = 0;
    this.leadTarget = { x: player?.x || 0, y: player?.y || 0 };
    this.leadTangent = { x: 1, y: 0 };
    this.formation = null;
    this.leadDistance = 75; // Distance in px ahead of Rocky along path
    this.recalcCooldown = 0;

    // Rocky movement tracking for patience & waiting
    this.lastPlayerX = player?.x || 0;
    this.lastPlayerY = player?.y || 0;
    this.stationaryTime = 0; // Seconds player has stood still
    this.isPlayerMoving = false;

    // Cluster visibility & alpha fading
    this.clusterAlpha = 0;
    this.targetClusterAlpha = 0;

    // Arrival state & celebration
    this.hasArrived = false;
    this.arrivalTimer = 0;
    this.arrivalOrigin = { x: 0, y: 0 };

    // Firefly entities: Brighter Scout (leads furthest ahead) + Leader + 2 Flankers
    const px = player?.x || 0;
    const py = player?.y || 0;
    this.fireflies = [
      {
        id: 'leader',
        x: px,
        y: py,
        vx: 0,
        vy: 0,
        size: 3.2,
        glowRadius: 14,
        baseSpeed: 200,
        bobPhase: 0,
        bobSpeed: 0.0035,
        bobAmp: 3.5,
        haloColor: 0xffb300,
        haloAlpha: 0.44,
        coreColor: 0xffffff,
        wingAngle: 0,
      },
      {
        id: 'flankerLeft',
        x: px - 12,
        y: py + 10,
        vx: 0,
        vy: 0,
        size: 2.5,
        glowRadius: 10,
        baseSpeed: 190,
        bobPhase: 1.4,
        bobSpeed: 0.0042,
        bobAmp: 4.2,
        haloColor: 0xffca28,
        haloAlpha: 0.38,
        coreColor: 0xfff9c4,
        wingAngle: 0,
      },
      {
        id: 'flankerRight',
        x: px + 12,
        y: py + 10,
        vx: 0,
        vy: 0,
        size: 2.4,
        glowRadius: 10,
        baseSpeed: 185,
        bobPhase: 2.8,
        bobSpeed: 0.0038,
        bobAmp: 3.8,
        haloColor: 0xffd54f,
        haloAlpha: 0.36,
        coreColor: 0xfff9c4,
        wingAngle: 0,
      },
      {
        id: 'scout',
        x: px,
        y: py - 20,
        vx: 0,
        vy: 0,
        size: 2.8,
        glowRadius: 13,
        baseSpeed: 235,
        bobPhase: 4.1,
        bobSpeed: 0.0055,
        bobAmp: 5.0,
        haloColor: 0xffea00, // Bright golden scout halo
        haloAlpha: 0.52,
        coreColor: 0xffffff,
        wingAngle: 0,
      },
    ];

    // Subtle drifting sparkle particles
    this.sparks = [];
    this.sparkTimer = 0;

    // Listen to StoryManager updates (quests, chapters, flags, toggle)
    this.unsubscribeStory = this.story.subscribe((type, detail) => {
      if (type === 'quest' || type === 'chapter' || type === 'flag' || type === 'firefly_guidance' || type === 'reset') {
        this.enabled = this.story.isFireflyGuidanceEnabled ? this.story.isFireflyGuidanceEnabled() : true;
        this.refreshDestinationAndPath(true);
      }
    });

    // Initial destination check
    this.refreshDestinationAndPath(true);
  }

  /**
   * Toggles firefly guidance ON/OFF smoothly.
   */
  toggleGuidance() {
    if (this.story?.toggleFireflyGuidance) {
      this.story.toggleFireflyGuidance();
    } else {
      this.enabled = !this.enabled;
    }

    if (this.enabled && this.activeDestination) {
      this.audio.playFireflyChime();
      this.spawnIntroGlowAroundPlayer();
    }
  }

  /**
   * Checks whether fireflies are actively guiding Rocky right now.
   */
  isGuiding() {
    return Boolean(this.enabled && this.activeDestination && !this.hasArrived);
  }

  /**
   * Returns active destination metadata { x, y, name } or null.
   */
  getActiveDestination() {
    return this.activeDestination;
  }

  /**
   * Reads active quests and resolves the current scene destination.
   */
  refreshDestinationAndPath(forceRecalc = false) {
    if (!this.player || !this.map) return;

    const activeQuests = this.story.getActiveQuests();
    const activeQuest = activeQuests.length > 0 ? activeQuests[0] : null;

    const nextDest = activeQuest
      ? resolveQuestDestination({
          quest: activeQuest,
          sceneKey: this.sceneKey,
          story: this.story,
          player: { x: this.player.x, y: this.player.y },
        })
      : null;

    const destChanged =
      (!this.activeDestination && nextDest) ||
      (this.activeDestination && !nextDest) ||
      (this.activeDestination && nextDest && (this.activeDestination.x !== nextDest.x || this.activeDestination.y !== nextDest.y));

    this.activeDestination = nextDest;

    if (!this.enabled || !this.activeDestination) {
      this.targetClusterAlpha = 0;
      this.path = [];
      this.hasArrived = false;
      return;
    }

    // Check first-time magical discovery moment
    this.checkFirstDiscovery();

    if (destChanged || forceRecalc || this.path.length === 0) {
      this.computePathToDestination();
    }
  }

  /**
   * Displays the gentle introductory toast and chime the very first time fireflies appear.
   */
  checkFirstDiscovery() {
    if (!this.enabled || !this.activeDestination) return;
    if (this.story && !this.story.hasFlag('firefly_discovered')) {
      this.story.setFlag('firefly_discovered', true);
      this.audio.playFireflyChime();
      if (this.scene.hudSystem && typeof this.scene.hudSystem.showToast === 'function') {
        this.scene.hudSystem.showToast(
          '✨ Warm golden fireflies gather near you... Follow their gentle light! (Press [G] or tap ✨ Guide to toggle)',
          5000
        );
      }
    }
  }

  /**
   * Computes the walkable path from player to destination using PathfindingSystem.
   */
  computePathToDestination() {
    if (!this.activeDestination || !this.player || !this.map) return;

    const boundsW = this.scene?.physics?.world?.bounds?.width;
    const boundsH = this.scene?.physics?.world?.bounds?.height;
    const mapWidth = this.map?.width || (this.map?.cols ? this.map.cols * 32 : (boundsW || 3328));
    const mapHeight = this.map?.height || (this.map?.rows ? this.map.rows * 32 : (boundsH || 2048));
    const obstacleRects = this.map.obstacleRects || [];
    const restrictedZones = this.sceneKey === 'CollegeScene' ? BPUT_RESTRICTED_FOLLOW_ZONES : [];

    this.path = findWalkablePath({
      startX: this.player.x,
      startY: this.player.y,
      targetX: this.activeDestination.x,
      targetY: this.activeDestination.y,
      width: mapWidth,
      height: mapHeight,
      tileSize: 32,
      obstacleRects,
      restrictedZones,
      padding: 6,
    });

    this.pathIndex = 0;
    this.hasArrived = false;
    this.targetClusterAlpha = 1;

    // Immediately compute leading formation so fireflies orient ahead
    this.updateLeadWaypoint();

    // Reposition fireflies near Rocky if they were faded out
    if (this.clusterAlpha < 0.2) {
      this.spawnIntroGlowAroundPlayer();
    }
  }

  spawnIntroGlowAroundPlayer() {
    if (!this.player) return;
    const px = this.player.x || 0;
    const py = this.player.y || 0;

    // If formation is available, place fireflies directly at their leading targets
    if (this.formation) {
      const targets = {
        leader: this.formation.leader,
        flankerLeft: this.formation.flankerLeft,
        flankerRight: this.formation.flankerRight,
        scout: this.formation.scout,
      };
      this.fireflies.forEach((f) => {
        const t = targets[f.id] || this.formation.leader;
        f.x = t.x;
        f.y = t.y;
        f.vx = 0;
        f.vy = 0;
        f.drawX = f.x;
        f.drawY = f.y;
      });
      return;
    }

    this.fireflies.forEach((f, i) => {
      const angle = (i / this.fireflies.length) * Math.PI * 2;
      f.x = px + Math.cos(angle) * 18;
      f.y = py + Math.sin(angle) * 18;
      f.vx = 0;
      f.vy = 0;
      f.drawX = f.x;
      f.drawY = f.y;
    });
  }

  /**
   * Main per-frame update loop.
   */
  update(time, delta) {
    const deltaSec = Math.min(0.1, delta / 1000);

    // Track Rocky's movement for patience and waiting
    const movedDist = Math.hypot(this.player.x - this.lastPlayerX, this.player.y - this.lastPlayerY);
    this.isPlayerMoving = movedDist > 0.8;
    this.lastPlayerX = this.player.x;
    this.lastPlayerY = this.player.y;

    if (this.isPlayerMoving) {
      this.stationaryTime = 0;
    } else {
      this.stationaryTime += deltaSec;
    }

    // Alpha fade in/out
    this.clusterAlpha = Phaser.Math.Linear(this.clusterAlpha, this.targetClusterAlpha, deltaSec * 3.5);

    // Periodic destination & path re-evaluation
    this.recalcCooldown -= deltaSec;
    if (this.recalcCooldown <= 0) {
      this.recalcCooldown = 1.0;
      this.refreshDestinationAndPath(false);
    }

    // Handle arrival celebration
    if (this.hasArrived) {
      this.updateArrivalCelebration(time, deltaSec);
      this.updateSparks(deltaSec);
      this.renderGraphics(time);
      return;
    }

    // If disabled or no destination, render any fading sparks and return
    if (!this.enabled || !this.activeDestination || this.path.length === 0) {
      this.targetClusterAlpha = 0;
      this.updateSparks(deltaSec);
      if (this.clusterAlpha > 0.01) {
        this.renderGraphics(time);
      } else {
        this.graphics.clear();
      }
      return;
    }

    // Check if Rocky has reached destination (< 28 px)
    const distToDest = Math.hypot(this.player.x - this.activeDestination.x, this.player.y - this.activeDestination.y);
    if (distToDest < 28) {
      this.triggerArrivalCelebration();
      this.updateArrivalCelebration(time, deltaSec);
      this.updateSparks(deltaSec);
      this.renderGraphics(time);
      return;
    }

    // Update leading waypoint along path
    this.updateLeadWaypoint();

    // Check if Rocky moved off-path (> 110 px from closest path segment)
    this.checkOffPathAndRecalculate();

    // Update firefly physics & floating
    this.updateFireflies(time, deltaSec);

    // Emit trailing sparkles
    this.emitSparks(deltaSec);
    this.updateSparks(deltaSec);

    // Draw fireflies and sparkles
    this.renderGraphics(time);
  }

  /**
   * Computes the leading formation ahead of Rocky along the calculated walkable route.
   * Guarantees the leader and cluster stay 65–100px strictly AHEAD of Rocky along the path tangent,
   * and the brighter scout is positioned furthest ahead to guide turns.
   */
  updateLeadWaypoint() {
    if (!this.path || this.path.length === 0 || !this.player) return;

    this.formation = calculateFireflyLeadingFormation({
      path: this.path,
      playerX: this.player.x,
      playerY: this.player.y,
      leadDistance: this.leadDistance, // 75px
      scoutAhead: 26,                  // 75 + 26 = 101px ahead
      flankerBack: 14,                 // 75 - 14 = 61px ahead
      flankerSpread: 12,
    });

    if (!this.formation) return;

    this.leadTarget.x = this.formation.leader.x;
    this.leadTarget.y = this.formation.leader.y;
    this.leadTangent.x = this.formation.forwardTangent.x;
    this.leadTangent.y = this.formation.forwardTangent.y;
    this.pathIndex = this.formation.projection.segIndex;
  }

  /**
   * If Rocky took a wrong turn or wandered off-path (> 90px away from the route),
   * smoothly recalculate path immediately so fireflies lead along the correct new route.
   */
  checkOffPathAndRecalculate() {
    if (!this.path || this.path.length === 0 || !this.formation) return;

    const distToPath = this.formation.projection?.distance ?? 0;

    // If Rocky took a wrong turn or walked > 90px away from the route, re-route immediately
    if (distToPath > 90 && this.recalcCooldown < 0.6) {
      this.recalcCooldown = 1.0;
      this.computePathToDestination();
    }
  }

  /**
   * Updates firefly positions, velocities, wing flutters, and organic bobbing.
   * Fireflies strictly lead ahead of Rocky:
   * - Scout flies furthest ahead.
   * - Leader stays centered on the lead target ahead.
   * - Flankers frame the leader in a forward-pointing wedge formation.
   * - Speed dynamically scales to prevent Rocky from overtaking them.
   * - When Rocky stops, fireflies hold position ahead and wait.
   */
  updateFireflies(time, deltaSec) {
    if (!this.formation) return;

    const leader = this.fireflies[0];

    // Distance between Rocky and leader
    const distToPlayer = Math.hypot(leader.x - this.player.x, leader.y - this.player.y);

    // If Rocky is moving and getting close (< 75px), fireflies speed up so they stay ahead!
    let speedBoost = 1.0;
    if (this.isPlayerMoving && distToPlayer < 75) {
      speedBoost = 1.0 + Math.min(0.8, (75 - distToPlayer) / 40); // up to 1.8x
    }

    const targets = {
      leader: this.formation.leader,
      flankerLeft: this.formation.flankerLeft,
      flankerRight: this.formation.flankerRight,
      scout: this.formation.scout,
    };

    for (let i = 0; i < this.fireflies.length; i++) {
      const f = this.fireflies[i];
      const target = targets[f.id] || this.formation.leader;

      const dx = target.x - f.x;
      const dy = target.y - f.y;
      const dist = Math.hypot(dx, dy);

      const targetSpeed = f.baseSpeed * speedBoost;

      if (dist > 2) {
        f.vx = Phaser.Math.Linear(f.vx, (dx / dist) * targetSpeed, deltaSec * 8);
        f.vy = Phaser.Math.Linear(f.vy, (dy / dist) * targetSpeed, deltaSec * 8);
      } else {
        f.vx = Phaser.Math.Linear(f.vx, 0, deltaSec * 10);
        f.vy = Phaser.Math.Linear(f.vy, 0, deltaSec * 10);
      }

      f.x += f.vx * deltaSec;
      f.y += f.vy * deltaSec;

      // Natural harmonic floating/bobbing
      const bobY = Math.sin(time * f.bobSpeed + f.bobPhase) * f.bobAmp;
      const bobX = Math.cos(time * f.bobSpeed * 0.75 + f.bobPhase) * (f.bobAmp * 0.4);
      f.drawX = f.x + bobX;
      f.drawY = f.y + bobY;
      f.wingAngle = Math.sin(time * (0.035 + i * 0.003) + f.bobPhase) * 0.7;
    }
  }

  /**
   * Triggers the celebratory spiral and sparkle burst when reaching the destination.
   */
  triggerArrivalCelebration() {
    if (this.hasArrived) return;
    this.hasArrived = true;
    this.arrivalTimer = 0;
    this.arrivalOrigin.x = this.activeDestination.x;
    this.arrivalOrigin.y = this.activeDestination.y;
    this.audio.playFireflyChime();

    // Burst of celebratory golden sparks
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2;
      const spd = 35 + Math.random() * 45;
      this.sparks.push({
        x: this.arrivalOrigin.x,
        y: this.arrivalOrigin.y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 15,
        alpha: 1.0,
        life: 0.9 + Math.random() * 0.4,
        size: 1.8 + Math.random() * 1.2,
        color: i % 2 === 0 ? 0xfff59d : 0xffca28,
      });
    }
  }

  /**
   * Animates fireflies in a celebratory spiral around the destination before dissolving.
   */
  updateArrivalCelebration(time, deltaSec) {
    this.arrivalTimer += deltaSec;
    const progress = Math.min(1.0, this.arrivalTimer / 1.4);

    // Spiraling radius expands then contracts
    const spiralRadius = 24 * Math.sin(progress * Math.PI);
    const rotSpeed = 3.2;

    this.fireflies.forEach((f, i) => {
      const baseAngle = (i / this.fireflies.length) * Math.PI * 2;
      const currentAngle = baseAngle + time * 0.004 * rotSpeed;
      f.drawX = this.arrivalOrigin.x + Math.cos(currentAngle) * spiralRadius;
      f.drawY = this.arrivalOrigin.y + Math.sin(currentAngle) * (spiralRadius * 0.6) - progress * 20;
      f.wingAngle = Math.sin(time * 0.05 + i) * 0.8;
    });

    // Fade cluster away towards end of celebration
    if (progress > 0.65) {
      this.clusterAlpha = Phaser.Math.Linear(this.clusterAlpha, 0, deltaSec * 4);
    }

    if (progress >= 1.0) {
      this.path = [];
      this.activeDestination = null;
      this.hasArrived = false;
      this.targetClusterAlpha = 0;
    }
  }

  /**
   * Emits subtle golden sparkle particles behind the leading fireflies.
   * Particles drift backward opposite to the route tangent, trailing gently toward Rocky.
   */
  emitSparks(deltaSec) {
    this.sparkTimer -= deltaSec;
    if (this.sparkTimer <= 0 && this.clusterAlpha > 0.3) {
      this.sparkTimer = 0.12; // Every 120ms
      const leader = this.fireflies[0];
      const tangent = this.leadTangent || { x: 1, y: 0 };

      // Stream particles backward along path direction
      const backAngle = Math.atan2(-tangent.y, -tangent.x);
      const angleSpread = (Math.random() - 0.5) * 0.65;
      const sparkSpeed = 16 + Math.random() * 16;

      this.sparks.push({
        x: leader.drawX + (Math.random() - 0.5) * 6,
        y: leader.drawY + (Math.random() - 0.5) * 6,
        vx: Math.cos(backAngle + angleSpread) * sparkSpeed,
        vy: Math.sin(backAngle + angleSpread) * sparkSpeed - 4, // slight airy buoyancy
        alpha: 0.95,
        life: 0.55 + Math.random() * 0.25,
        size: 1.5,
        color: Math.random() > 0.4 ? 0xfff9c4 : 0xffe082,
      });
    }
  }

  /**
   * Advances and cleans up fading spark particles.
   */
  updateSparks(deltaSec) {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * deltaSec;
      s.y += s.vy * deltaSec;
      s.alpha -= deltaSec * 1.7;
      if (s.alpha <= 0) {
        this.sparks.splice(i, 1);
      }
    }
  }

  /**
   * Renders the complete firefly cluster and sparkle trails via Phaser Graphics.
   */
  renderGraphics(time) {
    this.graphics.clear();
    if (this.clusterAlpha <= 0.005) return;

    // 1. Draw subtle sparkling trail particles
    for (let i = 0; i < this.sparks.length; i++) {
      const s = this.sparks[i];
      this.graphics.fillStyle(s.color, Math.max(0, s.alpha * this.clusterAlpha));
      this.graphics.fillCircle(s.x, s.y, s.size);
    }

    // 2. Draw each firefly entity
    for (let i = 0; i < this.fireflies.length; i++) {
      const f = this.fireflies[i];
      const x = f.drawX;
      const y = f.drawY;

      // Outer soft amber halo
      this.graphics.fillStyle(f.haloColor, f.haloAlpha * this.clusterAlpha);
      this.graphics.fillCircle(x, y, f.glowRadius);

      // Brighter inner amber halo
      this.graphics.fillStyle(0xffe082, f.haloAlpha * 1.5 * this.clusterAlpha);
      this.graphics.fillCircle(x, y, f.glowRadius * 0.5);

      // Warm white/golden core
      this.graphics.fillStyle(f.coreColor, 0.95 * this.clusterAlpha);
      this.graphics.fillCircle(x, y, f.size);

      // Tiny fluttering pixel wings
      const wingLength = f.size * 1.35;
      const wingOffsetY = Math.sin(f.wingAngle) * 2.2;
      this.graphics.lineStyle(1.2, 0xffffff, 0.72 * this.clusterAlpha);

      // Left wing
      this.graphics.beginPath();
      this.graphics.moveTo(x - 1, y - 1);
      this.graphics.lineTo(x - 1 - wingLength, y - 1 - wingOffsetY);
      this.graphics.strokePath();

      // Right wing
      this.graphics.beginPath();
      this.graphics.moveTo(x + 1, y - 1);
      this.graphics.lineTo(x + 1 + wingLength, y - 1 - wingOffsetY);
      this.graphics.strokePath();
    }
  }

  /**
   * Cleans up all listeners, graphics, and timers cleanly on scene shutdown.
   */
  destroy() {
    if (this.unsubscribeStory) {
      this.unsubscribeStory();
      this.unsubscribeStory = null;
    }

    if (this.graphics) {
      this.graphics.clear();
      this.graphics.destroy();
      this.graphics = null;
    }

    this.fireflies = [];
    this.sparks = [];
    this.path = [];
    this.activeDestination = null;
    this.formation = null;
  }
}
