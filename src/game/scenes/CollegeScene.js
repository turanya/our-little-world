import Phaser from 'phaser';
import Player from '../entities/Player.js';
import Anya from '../entities/Anya.js';
import BPUTCampusMap, { BPUT_WORLD_WIDTH, BPUT_WORLD_HEIGHT } from '../world/BPUTCampusMap.js';
import { InputManager } from '../core/InputManager.js';
import MobileControls from '../systems/MobileControls.js';
import InteractionSystem from '../systems/InteractionSystem.js';
import HUDSystem from '../systems/HUDSystem.js';
import CameraZoomSystem from '../systems/CameraZoomSystem.js';
import FireflyNavigationSystem from '../systems/FireflyNavigationSystem.js';
import AtmosphereSystem from '../systems/AtmosphereSystem.js';
import AmbientNPCSpawner from '../systems/AmbientNPCSpawner.js';
import FollowPathAI, {
  BPUT_RESTRICTED_FOLLOW_ZONES,
  isPointInRestrictedZones,
} from '../systems/FollowPathAI.js';
import storyManager from '../systems/StoryManager.js';
import npcScheduleSystem from '../systems/NPCScheduleSystem.js';
import { ensureChapter1Initialized, CHAPTER_1_QUESTS } from '../../data/storyChapter1.js';
import { ensureChapter2Unlocked } from '../../data/storyChapter2.js';
import { ensureChapter3Unlocked } from '../../data/storyChapter3.js';
import { ensureChapter4Unlocked } from '../../data/storyChapter4.js';
import { ensureChapter5Unlocked } from '../../data/storyChapter5.js';

/**
 * CollegeScene is the main playable BPUT campus environment scene.
 * Coordinates the historical BPUT campus map, Rocky (playable protagonist),
 * scheduled Anya NPC placement (e.g. BPUT Park), doorway transitions,
 * MobileControls, StoryManager + Journal lock, afternoon atmosphere, and HUD.
 */
export default class CollegeScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CollegeScene' });
    this.map = null;
    this.followAI = null;
    this.playerAnyaCollider = null;
    this.player = null; // Rocky (Main Playable Character)
    this.anya = null;   // Anya (Non-Playable Character — spawned via NPCScheduleSystem)
    this.npcs = [];
    this.mobileControls = null;
    this.inputManager = null;
    this.interactionSystem = null;
    this.hudSystem = null;
    this.zoomSystem = null;
    this.fireflyNav = null;
    this.atmosphereSystem = null;
    this.ambientSpawner = null;
    this.followAI = null;
    this.playerAnyaCollider = null;
    this.handleToggleWalkKey = null;
    this.unsubscribeStory = null;
    this.isTransitioning = false;
    this.entryData = null;
  }

  init(data) {
    this.isTransitioning = false;
    this.entryData = data || {};
  }

  create() {
    // Ensure Chapter 1 & starting quest are initialized on fresh runs,
    // and upgrade existing completed saves into Chapters 2, 3 & 4 cleanly.
    ensureChapter1Initialized(storyManager);
    ensureChapter2Unlocked(storyManager);
    ensureChapter3Unlocked(storyManager);
    ensureChapter4Unlocked(storyManager);
    ensureChapter5Unlocked(storyManager);

    this.physics.world.setBounds(0, 0, BPUT_WORLD_WIDTH, BPUT_WORLD_HEIGHT);

    // Build the 6-layer historical BPUT campus map
    this.map = new BPUTCampusMap(this);
    this.map.build();

    // Determine Rocky's spawn coordinates: return doorway or CUPGS start
    const spawns = this.map.getSpawnPoints();
    const spawnX = typeof this.entryData.spawnX === 'number' ? this.entryData.spawnX : spawns.rocky.x;
    const spawnY = typeof this.entryData.spawnY === 'number' ? this.entryData.spawnY : spawns.rocky.y;
    const initialDir = this.entryData.direction || 'down';
    const outfit = this.entryData.outfit || storyManager.getOutfit();

    // Spawn Rocky (MAIN PLAYABLE CHARACTER)
    this.player = new Player(this, spawnX, spawnY, outfit, initialDir, 'outdoor');
    this.physics.add.collider(this.player, this.map.obstaclesGroup);

    // Spawn Anya via Walk-Together Mode (if active) or NPCScheduleSystem (e.g., BPUT Park)
    this.npcs = [];
    this.anya = null;
    this.followAI = null;
    this.playerAnyaCollider = null;
    const walkActive = storyManager.isWalkTogetherActive();
    const anyaPlacement = npcScheduleSystem.getPlacementForScene('anya', 'CollegeScene', storyManager);

    if (walkActive) {
      // Never spawn Anya inside restricted hostel areas; wait respectfully at hostel road if Rocky exits Himalaya Hall
      const inHostelZone = isPointInRestrictedZones(spawnX, spawnY, BPUT_RESTRICTED_FOLLOW_ZONES);
      const ax = inHostelZone ? 29 * 32 : spawnX + 34;
      const ay = inHostelZone ? 34.5 * 32 : spawnY + 4;
      this.anya = new Anya(this, ax, ay, initialDir);
      this.npcs.push(this.anya);
      this.physics.add.collider(this.anya, this.map.obstaclesGroup);
    } else if (anyaPlacement) {
      this.anya = new Anya(this, anyaPlacement.x, anyaPlacement.y, anyaPlacement.facing);
      this.npcs.push(this.anya);
      this.physics.add.collider(this.anya, this.map.obstaclesGroup);
      this.playerAnyaCollider = this.physics.add.collider(this.player, this.anya);
    }

    if (this.anya) {
      this.followAI = new FollowPathAI(this.anya, this.player, {
        speed: 144,
        minFollowDistance: 38,
        restrictedZones: BPUT_RESTRICTED_FOLLOW_ZONES,
        obstacles: this.map.obstacleRects || [],
        enabled: walkActive,
      });
    }

    // Camera follow
    const camera = this.cameras.main;
    camera.setBounds(0, 0, BPUT_WORLD_WIDTH, BPUT_WORLD_HEIGHT);
    camera.startFollow(this.player, true, 0.08, 0.08);
    camera.roundPixels = true;
    camera.setBackgroundColor('#14121e');
    camera.fadeIn(300, 0, 0, 0);

    // HUD
    this.hudSystem = new HUDSystem(this, this.map, this.player, this.npcs, {
      showMinimap: true,
      subtitle: 'BPUT Campus • Chhend, Rourkela',
      story: storyManager,
    });

    // Adaptive Mobile Virtual Controls + Unified Input Manager
    this.mobileControls = new MobileControls(this, {
      onVisibilityChange: (visible) => {
        if (this.hudSystem) this.hudSystem.setMobileControlsVisible(visible);
      },
    });
    this.hudSystem.setMobileControlsVisible(this.mobileControls.isVisible);

    this.inputManager = new InputManager(this, this.mobileControls);
    this.inputManager.init();

    // Interactive Objects, NPC Dialogue & Doorway Transitions
    this.interactionSystem = new InteractionSystem(this, this.player, this.map, this.npcs, {
      onTransition: (transition) => this.handleSceneTransition(transition),
      mobileControls: this.mobileControls,
      story: storyManager,
    });

    // Dynamic time-of-day lighting, evening lamp-post glows & drifting leaves in BPUT Park
    this.atmosphereSystem = new AtmosphereSystem(this, {
      mode: 'outdoor',
      leafBounds: this.map.getBputParkBounds(),
      lampPositions: this.map.getLampPostPositions(),
    });

    // Smooth, multi-input Camera Zoom System (Wheel, +/-/Z/X keys, Mobile Pinch, HUD buttons)
    this.zoomSystem = new CameraZoomSystem(this, this.cameras.main, [
      this.hudSystem.hudContainer,
      this.interactionSystem.dialogueContainer,
      this.interactionSystem.choicesContainer,
      this.mobileControls?.container,
    ]);
    this.hudSystem.setZoomSystem(this.zoomSystem);

    // Magical Firefly Quest Navigation System
    this.fireflyNav = new FireflyNavigationSystem(this, this.player, this.map);
    this.hudSystem.setFireflySystem(this.fireflyNav);

    // Lightweight, non-blocking ambient campus students
    this.ambientSpawner = new AmbientNPCSpawner(this, 'CollegeScene');

    // Pause movement & hide touch controls while Journal, Phone, or Wardrobe modal is open;
    // sync FollowPathAI when Walk-Together Mode toggles.
    this.unsubscribeStory = storyManager.subscribe((type, detail) => {
      if ((type === 'journal' || type === 'phone' || type === 'wardrobe') && this.player) {
        const paused = storyManager.isModalOpen() || this.interactionSystem?.isDialogueOpen;
        this.player.setFrozen(paused);
        if (this.mobileControls) {
          this.mobileControls.setDialogueActive(paused);
        }
      } else if (type === 'walk_together') {
        const active = Boolean(detail?.active);
        if (this.followAI) {
          this.followAI.setEnabled(active);
        }
        if (this.playerAnyaCollider) {
          this.playerAnyaCollider.active = !active;
        }
      }
    });

    // Quick [F] hotkey to toggle Walk-Together Mode once unlocked (post June 5, 2023)
    this.handleToggleWalkKey = () => {
      if (storyManager.isModalOpen() || this.interactionSystem?.isDialogueOpen) return;
      if (!storyManager.isWalkTogetherUnlocked()) return;
      if (storyManager.isWalkTogetherActive()) {
        storyManager.setWalkTogether(false);
      } else if (this.anya) {
        storyManager.setWalkTogether(true);
      }
    };
    if (this.input?.keyboard) {
      this.input.keyboard.on('keydown-F', this.handleToggleWalkKey);
    }

    this.events.once('shutdown', this.handleShutdown, this);
  }

  handleSceneTransition(transition) {
    if (this.isTransitioning || !transition?.targetScene) return;
    this.isTransitioning = true;
    this.player.setFrozen(true);

    const payload = {
      returnX: transition.returnX ?? this.player.x,
      returnY: transition.returnY ?? this.player.y,
      returnDirection: transition.returnDirection || 'down',
      outfit: this.player.outfit,
    };

    let transitioned = false;
    const doSwitch = () => {
      if (transitioned) return;
      transitioned = true;
      this.scene.start(transition.targetScene, payload);
    };

    if (this.cameras?.main) {
      this.cameras.main.fadeOut(240, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', doSwitch);
      setTimeout(doSwitch, 280);
    } else {
      doSwitch();
    }
  }

  update(time, delta) {
    if (!this.player || !this.inputManager || this.isTransitioning) return;

    if (this.zoomSystem) {
      this.zoomSystem.update(delta);
    }

    if (this.fireflyNav) {
      this.fireflyNav.update(time, delta);
    }

    // Pause gameplay updates while Journal or Phone overlay is open
    if (storyManager.isModalOpen()) {
      this.player.setFrozen(true);
      return;
    }

    if (this.interactionSystem.isDialogueOpen) {
      const nav = this.inputManager.getMenuNavJustDown();
      if (nav !== 0) {
        this.interactionSystem.handleChoiceNavigation(nav);
      }
    }

    const moveVector = this.inputManager.getMovementVector();
    this.player.update(moveVector, delta);

    if (this.followAI) {
      this.followAI.update();
    }

    for (const npc of this.npcs) {
      if (npc.active) {
        npc.update();
      }
    }

    if (this.inputManager.isActionJustDown()) {
      this.interactionSystem.handleAction();
    }

    this.interactionSystem.update();
    this.hudSystem.update();

    // Update Quest 2 arrival objective when Rocky reaches BPUT Park
    if (
      this.hudSystem.currentZone === 'BPUT Park' &&
      storyManager.getQuestStatus(CHAPTER_1_QUESTS.beeNotes.id) === 'active' &&
      !storyManager.hasFlag('reached_bput_park_q2')
    ) {
      storyManager.setFlag('reached_bput_park_q2', true);
      storyManager.updateQuestStep(
        CHAPTER_1_QUESTS.beeNotes.id,
        'Talk to Anya at BPUT Park and ask for Basic Electrical Engineering notes.',
        0
      );
    }

    if (this.atmosphereSystem) {
      this.atmosphereSystem.update(time, delta);
    }
  }

  handleShutdown() {
    if (this.input?.keyboard && this.handleToggleWalkKey) {
      this.input.keyboard.off('keydown-F', this.handleToggleWalkKey);
      this.handleToggleWalkKey = null;
    }
    if (this.unsubscribeStory) {
      this.unsubscribeStory();
      this.unsubscribeStory = null;
    }
    if (this.inputManager) {
      this.inputManager.destroy();
      this.inputManager = null;
    }
    if (this.mobileControls) {
      this.mobileControls.destroy();
      this.mobileControls = null;
    }
    if (this.interactionSystem) {
      this.interactionSystem.destroy();
      this.interactionSystem = null;
    }
    if (this.hudSystem) {
      this.hudSystem.destroy();
      this.hudSystem = null;
    }
    if (this.zoomSystem) {
      this.zoomSystem.destroy();
      this.zoomSystem = null;
    }
    if (this.fireflyNav) {
      this.fireflyNav.destroy();
      this.fireflyNav = null;
    }
    if (this.atmosphereSystem) {
      this.atmosphereSystem.destroy();
      this.atmosphereSystem = null;
    }
    if (this.ambientSpawner) {
      this.ambientSpawner.destroy();
      this.ambientSpawner = null;
    }
    this.followAI = null;
    this.playerAnyaCollider = null;
    this.player = null;
    this.anya = null;
    this.npcs = [];
    this.map = null;
  }
}
