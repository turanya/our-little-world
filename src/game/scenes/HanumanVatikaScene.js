import Phaser from 'phaser';
import Player from '../entities/Player.js';
import Anya from '../entities/Anya.js';
import HanumanVatikaMap, { HV_WIDTH, HV_HEIGHT } from '../world/HanumanVatikaMap.js';
import { InputManager } from '../core/InputManager.js';
import MobileControls from '../systems/MobileControls.js';
import InteractionSystem from '../systems/InteractionSystem.js';
import HUDSystem from '../systems/HUDSystem.js';
import CameraZoomSystem from '../systems/CameraZoomSystem.js';
import FireflyNavigationSystem from '../systems/FireflyNavigationSystem.js';
import AtmosphereSystem from '../systems/AtmosphereSystem.js';
import FollowPathAI from '../systems/FollowPathAI.js';
import storyManager from '../systems/StoryManager.js';
import {
  CHAPTER_4_QUESTS,
  ensureChapter4Unlocked,
} from '../../data/storyChapter4.js';

/**
 * HanumanVatikaScene renders the respectful, peaceful explorable grounds of
 * Hanuman Vatika for Chapter 4 (Rocky & Anya's First Date during Hanuman Puja).
 * Rocky remains the sole player-controlled character while Anya walks beside
 * him gently using FollowPathAI.
 */
export default class HanumanVatikaScene extends Phaser.Scene {
  constructor() {
    super({ key: 'HanumanVatikaScene' });
    this.map = null;
    this.player = null;
    this.anya = null;
    this.npcs = [];
    this.followAI = null;
    this.mobileControls = null;
    this.inputManager = null;
    this.interactionSystem = null;
    this.hudSystem = null;
    this.zoomSystem = null;
    this.fireflyNav = null;
    this.atmosphereSystem = null;
    this.unsubscribeStory = null;
    this.isTransitioning = false;
    this.transitionData = null;
  }

  init(data) {
    this.isTransitioning = false;
    this.transitionData = data || {};
  }

  create() {
    ensureChapter4Unlocked(storyManager);
    this.physics.world.setBounds(0, 0, HV_WIDTH, HV_HEIGHT);

    const returnData = {
      spawnX: this.transitionData.returnX ?? 85 * 32,
      spawnY: this.transitionData.returnY ?? 19 * 32,
      direction: this.transitionData.returnDirection || 'left',
    };

    this.map = new HanumanVatikaMap(this, returnData);
    this.map.build();

    const spawn = this.map.getSpawnPoint();
    const outfit = this.transitionData.outfit || storyManager.getOutfit();
    this.player = new Player(this, spawn.x, spawn.y, outfit, spawn.direction, 'outdoor');
    this.physics.add.collider(this.player, this.map.obstaclesGroup);

    // Spawn Anya beside Rocky to explore Hanuman Vatika together
    this.anya = new Anya(this, spawn.x + 34, spawn.y + 8, 'up');
    this.anya.setContext('hanuman_vatika');
    this.npcs = [this.anya];
    this.physics.add.collider(this.anya, this.map.obstaclesGroup);

    this.followAI = new FollowPathAI(this.anya, this.player, {
      speed: 144,
      minFollowDistance: 40,
      obstacles: this.map.obstacleRects,
      enabled: true,
    });

    // Update Chapter 4 Objective 0 upon arriving at Hanuman Vatika
    if (
      storyManager.getQuestStatus(CHAPTER_4_QUESTS.hanumanVatika.id) === 'active' &&
      !storyManager.hasFlag('arrived_hanuman_vatika')
    ) {
      storyManager.setFlag('arrived_hanuman_vatika', true);
      storyManager.updateQuestStep(
        CHAPTER_4_QUESTS.hanumanVatika.id,
        'Explore the peaceful grounds with Anya (visit 2 spots), then pause at the Quiet Garden Bench.',
        0
      );
    }

    const camera = this.cameras.main;
    camera.setBounds(0, 0, HV_WIDTH, HV_HEIGHT);
    camera.startFollow(this.player, true, 0.09, 0.09);
    camera.roundPixels = true;
    camera.setBackgroundColor('#161421');
    camera.fadeIn(320, 0, 0, 0);

    this.hudSystem = new HUDSystem(this, this.map, this.player, this.npcs, {
      showMinimap: false,
      subtitle: 'Hanuman Vatika • Rourkela',
      story: storyManager,
    });

    this.mobileControls = new MobileControls(this);
    this.inputManager = new InputManager(this, this.mobileControls);
    this.inputManager.init();

    this.interactionSystem = new InteractionSystem(this, this.player, this.map, this.npcs, {
      onTransition: (transition) => this.handleSceneTransition(transition),
      mobileControls: this.mobileControls,
      story: storyManager,
    });

    this.atmosphereSystem = new AtmosphereSystem(this, {
      mode: 'outdoor',
      leafBounds: this.map.getGardenBounds(),
      lampPositions: this.map.getLampPositions(),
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

    this.unsubscribeStory = storyManager.subscribe((type) => {
      if ((type === 'journal' || type === 'phone' || type === 'wardrobe') && this.player) {
        const paused = storyManager.isModalOpen() || this.interactionSystem?.isDialogueOpen;
        this.player.setFrozen(paused);
        if (this.mobileControls) {
          this.mobileControls.setDialogueActive(paused);
        }
      }
    });

    this.events.once('shutdown', this.handleShutdown, this);
  }

  handleSceneTransition(transition) {
    if (this.isTransitioning || !transition?.targetScene) return;
    this.isTransitioning = true;
    this.player.setFrozen(true);

    const payload = {
      spawnX: transition.spawnX,
      spawnY: transition.spawnY,
      direction: transition.direction || 'left',
      outfit: this.player.outfit,
    };

    let transitioned = false;
    const doSwitch = () => {
      if (transitioned) return;
      transitioned = true;
      this.scene.start(transition.targetScene, payload);
    };

    if (this.cameras?.main) {
      this.cameras.main.fadeOut(260, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', doSwitch);
      setTimeout(doSwitch, 300);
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
      if (this.followAI) this.followAI.stopFollower();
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

    if (this.atmosphereSystem) {
      this.atmosphereSystem.update(time, delta);
    }
  }

  handleShutdown() {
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
    this.followAI = null;
    this.player = null;
    this.anya = null;
    this.npcs = [];
    this.map = null;
  }
}
