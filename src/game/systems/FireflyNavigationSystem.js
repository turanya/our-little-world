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

import { findWalkablePath } from './PathfindingSystem.js';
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

    // Firefly entities: Leader + 3 distinct companions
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
        glowRadius: 13,
        baseSpeed: 175,
        bobPhase: 0,
        bobSpeed: 0.0035,
        bobAmp: 3.5,
        haloColor: 0xffb300,
        haloAlpha: 0.42,
        coreColor: 0xffffff,
        wingAngle: 0,
        offsetX: 0,
        offsetY: 0,
      },
      {
        id: 'flankerLeft',
        x: px - 8,
        y: py + 6,
        vx: 0,
        vy: 0,
        size: 2.5,
        glowRadius: 9,
        baseSpeed: 165,
        bobPhase: 1.4,
        bobSpeed: 0.0042,
        bobAmp: 4.2,
        haloColor: 0xffca28,
        haloAlpha: 0.38,
        coreColor: 0xfff9c4,
        wingAngle: 0,
        offsetX: -10,
        offsetY: 7,
      },
      {
        id: 'flankerRight',
        x: px + 8,
        y: py + 7,
        vx: 0,
        vy: 0,
        size: 2.3,
        glowRadius: 9,
        baseSpeed: 160,
        bobPhase: 2.8,
        bobSpeed: 0.0038,
        bobAmp: 3.8,
        haloColor: 0xffd54f,
        haloAlpha: 0.36,
        coreColor: 0xfff9c4,
        wingAngle: 0,
        offsetX: 9,
        offsetY: 8,
      },
      {
        id: 'scout',
        x: px,
        y: py - 10,
        vx: 0,
        vy: 0,
        size: 2.2,
        glowRadius: 8,
        baseSpeed: 195,
        bobPhase: 4.1,
        bobSpeed: 0.0055,
        bobAmp: 5.0,
        haloColor: 0xffe082,
        haloAlpha: 0.34,
        coreColor: 0xffffff,
        wingAngle: 0,
        offsetX: 0,
        offsetY: -11,
        isSwooping: false,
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

    const mapWidth = this.map.width || (this.map.cols ? this.map.cols * 32 : 2048);
    const mapHeight = this.map.height || (this.map.rows ? this.map.rows * 32 : 1024);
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

    // Reposition fireflies near Rocky if they were faded out
    if (this.clusterAlpha < 0.2) {
      this.spawnIntroGlowAroundPlayer();
    }
  }

  spawnIntroGlowAroundPlayer() {
    const px = this.player?.x || 0;
    const py = this.player?.y || 0;
    this.fireflies.forEach((f, i) => {
      const angle = (i / this.fireflies.length) * Math.PI * 2;
      f.x = px + Math.cos(angle) * 18;
      f.y = py + Math.sin(angle) * 18;
      f.vx = 0;
      f.vy = 0;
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

    // Check if Rocky has reached destination (< 40 px)
    const distToDest = Math.hypot(this.player.x - this.activeDestination.x, this.player.y - this.activeDestination.y);
    if (distToDest < 42) {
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
   * Computes the target position ahead of Rocky along the smoothed path.
   */
  updateLeadWaypoint() {
    if (this.path.length === 0) return;

    // Find nearest point on path to player
    let closestIdx = 0;
    let minDist = Infinity;
    for (let i = 0; i < this.path.length; i++) {
      const d = Math.hypot(this.player.x - this.path[i].x, this.player.y - this.path[i].y);
      if (d < minDist) {
        minDist = d;
        closestIdx = i;
      }
    }

    this.pathIndex = closestIdx;

    // Advance forward along path by leadDistance (e.g. 70-80 px)
    let accumulated = 0;
    let leadX = this.path[closestIdx].x;
    let leadY = this.path[closestIdx].y;

    for (let i = closestIdx; i < this.path.length - 1; i++) {
      const segLen = Math.hypot(this.path[i + 1].x - this.path[i].x, this.path[i + 1].y - this.path[i].y);
      if (accumulated + segLen >= this.leadDistance) {
        const remaining = this.leadDistance - accumulated;
        const ratio = segLen > 0 ? remaining / segLen : 0;
        leadX = this.path[i].x + (this.path[i + 1].x - this.path[i].x) * ratio;
        leadY = this.path[i].y + (this.path[i + 1].y - this.path[i].y) * ratio;
        break;
      }
      accumulated += segLen;
      leadX = this.path[i + 1].x;
      leadY = this.path[i + 1].y;
    }

    // Patience adjustment:
    // If Rocky stopped (> 1.2s stationary), hold fireflies ~50px ahead along path so they wait patiently.
    // If Rocky falls far behind (> 140px), do not run away; pause and wait for him to catch up.
    const distToPlayer = Math.hypot(this.player.x - leadX, this.player.y - leadY);
    if (distToPlayer > 150) {
      // Pull lead point back towards Rocky along path so fireflies stay within view
      const clampRatio = 140 / distToPlayer;
      leadX = this.player.x + (leadX - this.player.x) * clampRatio;
      leadY = this.player.y + (leadY - this.player.y) * clampRatio;
    }

    this.leadTarget.x = leadX;
    this.leadTarget.y = leadY;
  }

  /**
   * If Rocky wandered off-path, smoothly recalculate path and have scout firefly guide him back.
   */
  checkOffPathAndRecalculate() {
    if (this.path.length === 0) return;

    let minDist = Infinity;
    for (let i = 0; i < this.path.length; i++) {
      const d = Math.hypot(this.player.x - this.path[i].x, this.player.y - this.path[i].y);
      if (d < minDist) minDist = d;
    }

    // If Rocky walked > 115 px away from the route, re-route immediately
    if (minDist > 115 && this.recalcCooldown < 0.6) {
      this.recalcCooldown = 1.2;
      this.computePathToDestination();

      // Scout firefly swoops back towards Rocky to call him
      const scout = this.fireflies.find((f) => f.id === 'scout');
      if (scout) {
        scout.isSwooping = true;
      }
    }
  }

  /**
   * Updates firefly positions, velocities, wing flutters, and organic bobbing.
   */
  updateFireflies(time, deltaSec) {
    const leader = this.fireflies[0];

    // Leader pursues leadTarget with smooth damping
    const ldx = this.leadTarget.x - leader.x;
    const ldy = this.leadTarget.y - leader.y;
    const lDist = Math.hypot(ldx, ldy);

    const leaderSpeed = lDist > 80 ? leader.baseSpeed * 1.3 : leader.baseSpeed;
    if (lDist > 4) {
      leader.vx = Phaser.Math.Linear(leader.vx, (ldx / lDist) * leaderSpeed, deltaSec * 5);
      leader.vy = Phaser.Math.Linear(leader.vy, (ldy / lDist) * leaderSpeed, deltaSec * 5);
    } else {
      leader.vx = Phaser.Math.Linear(leader.vx, 0, deltaSec * 6);
      leader.vy = Phaser.Math.Linear(leader.vy, 0, deltaSec * 6);
    }

    leader.x += leader.vx * deltaSec;
    leader.y += leader.vy * deltaSec;

    // Organic vertical & horizontal bobbing
    const lBobY = Math.sin(time * leader.bobSpeed + leader.bobPhase) * leader.bobAmp;
    const lBobX = Math.cos(time * leader.bobSpeed * 0.7 + leader.bobPhase) * 1.5;
    leader.drawX = leader.x + lBobX;
    leader.drawY = leader.y + lBobY;
    leader.wingAngle = Math.sin(time * 0.038) * 0.7;

    // Companions orbit around leader
    for (let i = 1; i < this.fireflies.length; i++) {
      const f = this.fireflies[i];

      let targetX = leader.x + f.offsetX;
      let targetY = leader.y + f.offsetY;

      // Scout special behavior: swoops closer to Rocky when player is lagging or off path
      if (f.id === 'scout' && f.isSwooping) {
        targetX = (leader.x + this.player.x) * 0.5;
        targetY = (leader.y + this.player.y) * 0.5 - 12;
        if (Math.hypot(f.x - targetX, f.y - targetY) < 16) {
          f.isSwooping = false;
        }
      }

      const dx = targetX - f.x;
      const dy = targetY - f.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 3) {
        f.vx = Phaser.Math.Linear(f.vx, (dx / dist) * f.baseSpeed, deltaSec * 6);
        f.vy = Phaser.Math.Linear(f.vy, (dy / dist) * f.baseSpeed, deltaSec * 6);
      } else {
        f.vx = Phaser.Math.Linear(f.vx, 0, deltaSec * 8);
        f.vy = Phaser.Math.Linear(f.vy, 0, deltaSec * 8);
      }

      f.x += f.vx * deltaSec;
      f.y += f.vy * deltaSec;

      const bobY = Math.sin(time * f.bobSpeed + f.bobPhase) * f.bobAmp;
      const bobX = Math.cos(time * f.bobSpeed * 0.8 + f.bobPhase) * 1.8;
      f.drawX = f.x + bobX;
      f.drawY = f.y + bobY;
      f.wingAngle = Math.sin(time * 0.035 + f.bobPhase) * 0.65;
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
   */
  emitSparks(deltaSec) {
    this.sparkTimer -= deltaSec;
    if (this.sparkTimer <= 0 && this.clusterAlpha > 0.3) {
      this.sparkTimer = 0.12; // Every 120ms
      const leader = this.fireflies[0];
      this.sparks.push({
        x: leader.drawX + (Math.random() - 0.5) * 6,
        y: leader.drawY + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 12,
        vy: 12 + Math.random() * 14, // Drifts gently downward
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
  }
}
