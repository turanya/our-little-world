import Phaser from 'phaser';
import Player from '../entities/Player.js';
import Anya from '../entities/Anya.js';
import PlutoneMallMap, { PM_WIDTH, PM_HEIGHT } from '../world/PlutoneMallMap.js';
import { InputManager } from '../core/InputManager.js';
import MobileControls from '../systems/MobileControls.js';
import InteractionSystem from '../systems/InteractionSystem.js';
import HUDSystem from '../systems/HUDSystem.js';
import CameraZoomSystem from '../systems/CameraZoomSystem.js';
import FireflyNavigationSystem from '../systems/FireflyNavigationSystem.js';
import AtmosphereSystem from '../systems/AtmosphereSystem.js';
import FollowPathAI from '../systems/FollowPathAI.js';
import storyManager from '../systems/StoryManager.js';
import { generatePlutoneMallAssets } from '../assets/assetGenerator.js';
import {
  CHAPTER_5_QUESTS,
  ensureChapter5Unlocked,
} from '../../data/storyChapter5.js';

/**
 * PlutoneMallScene renders the explorable shopping mall destination for
 * Milestone 15 (Rocky & Anya's Date: Moana 2 at Plutone Cinemas & Food Court).
 * Rocky is the sole player-controlled character while Anya accompanies him
 * using FollowPathAI.
 */
export default class PlutoneMallScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PlutoneMallScene' });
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
    ensureChapter5Unlocked(storyManager);
    generatePlutoneMallAssets(this);
    this.physics.world.setBounds(0, 0, PM_WIDTH, PM_HEIGHT);

    const returnData = {
      spawnX: this.transitionData.returnX ?? 85 * 32,
      spawnY: this.transitionData.returnY ?? 19 * 32,
      direction: this.transitionData.returnDirection || 'left',
    };

    this.map = new PlutoneMallMap(this, returnData);
    this.map.build();

    const spawn = this.map.getSpawnPoint();
    const outfit = this.transitionData.outfit || storyManager.getOutfit();
    this.player = new Player(this, spawn.x, spawn.y, outfit, spawn.direction, 'indoor');
    this.physics.add.collider(this.player, this.map.obstaclesGroup);

    // Spawn Anya beside Rocky to explore Plutone Mall together
    this.anya = new Anya(this, spawn.x + 32, spawn.y + 8, 'up');
    this.anya.setContext('plutone_mall');
    this.npcs = [this.anya];
    this.physics.add.collider(this.anya, this.map.obstaclesGroup);

    this.followAI = new FollowPathAI(this.anya, this.player, {
      speed: 144,
      minFollowDistance: 40,
      obstacles: this.map.obstacleRects,
      enabled: true,
    });

    // Mark Objective 0 complete upon entering Plutone Mall
    if (
      storyManager.getQuestStatus(CHAPTER_5_QUESTS.plutoneMall.id) === 'active' &&
      !storyManager.hasFlag('arrived_plutone_mall')
    ) {
      storyManager.setFlag('arrived_plutone_mall', true);
      storyManager.updateQuestStep(
        CHAPTER_5_QUESTS.plutoneMall.id,
        'Head to the Cinema box office & watch Moana 2 with Anya, then visit the Food Court.',
        0
      );
    }

    const camera = this.cameras.main;
    camera.setBounds(0, 0, PM_WIDTH, PM_HEIGHT);
    camera.startFollow(this.player, true, 0.09, 0.09);
    camera.roundPixels = true;
    camera.setBackgroundColor('#14121e');
    camera.fadeIn(320, 0, 0, 0);

    this.hudSystem = new HUDSystem(this, this.map, this.player, this.npcs, {
      showMinimap: false,
      subtitle: 'Plutone Mall • Cinema & Food Court',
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
      mode: 'indoor',
    });

    // Multi-input Camera Zoom System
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
    if (this.player) this.player.setFrozen(true);

    const payload = {
      spawnX: transition.spawnX,
      spawnY: transition.spawnY,
      direction: transition.direction || 'left',
      outfit: this.player?.outfit || 'casual',
    };

    let transitioned = false;
    const doSwitch = () => {
      if (transitioned) return;
      transitioned = true;
      this.scene.start(transition.targetScene, payload);
    };

    if (this.cameras?.main) {
      this.cameras.main.fadeOut(200, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', doSwitch);
      setTimeout(doSwitch, 240);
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
