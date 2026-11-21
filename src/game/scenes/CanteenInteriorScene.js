import Phaser from 'phaser';
import Player from '../entities/Player.js';
import Anya from '../entities/Anya.js';
import CanteenInteriorMap, {
  CANTEEN_INT_WIDTH,
  CANTEEN_INT_HEIGHT,
} from '../world/CanteenInteriorMap.js';
import { InputManager } from '../core/InputManager.js';
import MobileControls from '../systems/MobileControls.js';
import InteractionSystem from '../systems/InteractionSystem.js';
import HUDSystem from '../systems/HUDSystem.js';
import CameraZoomSystem from '../systems/CameraZoomSystem.js';
import FireflyNavigationSystem from '../systems/FireflyNavigationSystem.js';
import AtmosphereSystem from '../systems/AtmosphereSystem.js';
import AmbientNPCSpawner from '../systems/AmbientNPCSpawner.js';
import FollowPathAI from '../systems/FollowPathAI.js';
import storyManager from '../systems/StoryManager.js';
import npcScheduleSystem from '../systems/NPCScheduleSystem.js';

/**
 * CanteenInteriorScene renders the walkable interior of the BPUT Campus Canteen
 * and spawns Anya at the canteen dining hall when scheduled by NPCScheduleSystem.
 */
export default class CanteenInteriorScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CanteenInteriorScene' });
    this.map = null;
    this.player = null;
    this.anya = null;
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
    this.transitionData = null;
  }

  init(data) {
    this.isTransitioning = false;
    this.transitionData = data || {};
  }

  create() {
    this.physics.world.setBounds(0, 0, CANTEEN_INT_WIDTH, CANTEEN_INT_HEIGHT);

    const returnData = {
      spawnX: this.transitionData.returnX ?? 46.5 * 32,
      spawnY: this.transitionData.returnY ?? 47.6 * 32,
      direction: this.transitionData.returnDirection || 'down',
    };

    this.map = new CanteenInteriorMap(this, returnData);
    this.map.build();

    const spawn = this.map.getSpawnPoint();
    const outfit = this.transitionData.outfit || storyManager.getOutfit();
    this.player = new Player(this, spawn.x, spawn.y, outfit, spawn.direction, 'indoor');
    this.physics.add.collider(this.player, this.map.obstaclesGroup);

    // Spawn Anya via Walk-Together Mode (near entrance) or NPCScheduleSystem (dining hall)
    this.npcs = [];
    this.anya = null;
    this.followAI = null;
    this.playerAnyaCollider = null;
    const walkActive = storyManager.isWalkTogetherActive();
    const anyaPlacement = npcScheduleSystem.getPlacementForScene('anya', 'CanteenInteriorScene', storyManager);

    if (walkActive) {
      this.anya = new Anya(this, spawn.x - 28, spawn.y + 8, 'up');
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
        minFollowDistance: 36,
        obstacles: this.map.obstacleRects || [],
        enabled: walkActive,
      });
    }

    const camera = this.cameras.main;
    camera.setBounds(0, 0, CANTEEN_INT_WIDTH, CANTEEN_INT_HEIGHT);
    camera.startFollow(this.player, true, 0.1, 0.1);
    camera.roundPixels = true;
    camera.setBackgroundColor('#12101a');
    camera.fadeIn(260, 0, 0, 0);

    this.mobileControls = new MobileControls(this);
    this.inputManager = new InputManager(this, this.mobileControls);
    this.inputManager.init();

    this.interactionSystem = new InteractionSystem(this, this.player, this.map, this.npcs, {
      onTransition: (transition) => this.handleSceneTransition(transition),
      mobileControls: this.mobileControls,
      story: storyManager,
    });

    this.hudSystem = new HUDSystem(this, this.map, this.player, this.npcs, {
      showMinimap: false,
      subtitle: 'BPUT Campus Canteen',
      story: storyManager,
    });

    this.atmosphereSystem = new AtmosphereSystem(this, {
      mode: 'indoor',
      sunbeams: this.map.getWindowSunbeams(),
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

    // Subtle ambient canteen students & quiet dining chatter
    this.ambientSpawner = new AmbientNPCSpawner(this, 'CanteenInteriorScene');

    this.unsubscribeStory = storyManager.subscribe((type, detail) => {
      if ((type === 'journal' || type === 'phone' || type === 'wardrobe') && this.player) {
        const paused = storyManager.isModalOpen() || this.interactionSystem?.isDialogueOpen;
        this.player.setFrozen(paused);
        if (this.mobileControls) {
          this.mobileControls.setDialogueActive(paused);
        }
      } else if (type === 'walk_together') {
        const active = Boolean(detail?.active);
        if (this.followAI) this.followAI.setEnabled(active);
        if (this.playerAnyaCollider) this.playerAnyaCollider.active = !active;
      }
    });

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
      spawnX: transition.spawnX,
      spawnY: transition.spawnY,
      direction: transition.direction || 'down',
      outfit: this.player.outfit,
    };

    let transitioned = false;
    const doSwitch = () => {
      if (transitioned) return;
      transitioned = true;
      this.scene.start(transition.targetScene, payload);
    };

    if (this.cameras?.main) {
      this.cameras.main.fadeOut(220, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', doSwitch);
      setTimeout(doSwitch, 260);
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
