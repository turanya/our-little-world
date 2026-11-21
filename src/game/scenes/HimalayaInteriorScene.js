import Phaser from 'phaser';
import Player from '../entities/Player.js';
import HimalayaInteriorMap, {
  HIMALAYA_INT_WIDTH,
  HIMALAYA_INT_HEIGHT,
} from '../world/HimalayaInteriorMap.js';
import { InputManager } from '../core/InputManager.js';
import MobileControls from '../systems/MobileControls.js';
import InteractionSystem from '../systems/InteractionSystem.js';
import HUDSystem from '../systems/HUDSystem.js';
import CameraZoomSystem from '../systems/CameraZoomSystem.js';
import FireflyNavigationSystem from '../systems/FireflyNavigationSystem.js';
import AtmosphereSystem from '../systems/AtmosphereSystem.js';
import AmbientNPCSpawner from '../systems/AmbientNPCSpawner.js';
import storyManager from '../systems/StoryManager.js';
import { ensureChapter2Unlocked, CHAPTER_2_QUESTS } from '../../data/storyChapter2.js';
import { ensureChapter3Unlocked } from '../../data/storyChapter3.js';
import { ensureChapter4Unlocked } from '../../data/storyChapter4.js';

/**
 * HimalayaInteriorScene renders the walkable interior of Himalaya Hall of Residence
 * (Boys' Hostel), featuring Rocky's personal room (bed, study desk, functional wardrobe
 * to switch between casual & formal outfits), corridor, common room, and the permanently
 * closed connecting door facing Ganga Hall.
 */
export default class HimalayaInteriorScene extends Phaser.Scene {
  constructor() {
    super({ key: 'HimalayaInteriorScene' });
    this.map = null;
    this.player = null;
    this.npcs = [];
    this.mobileControls = null;
    this.inputManager = null;
    this.interactionSystem = null;
    this.hudSystem = null;
    this.zoomSystem = null;
    this.fireflyNav = null;
    this.atmosphereSystem = null;
    this.ambientSpawner = null;
    this.isTransitioning = false;
    this.transitionData = null;
  }

  init(data) {
    this.isTransitioning = false;
    this.transitionData = data || {};
  }

  create() {
    ensureChapter2Unlocked(storyManager);
    ensureChapter3Unlocked(storyManager);
    ensureChapter4Unlocked(storyManager);
    this.physics.world.setBounds(0, 0, HIMALAYA_INT_WIDTH, HIMALAYA_INT_HEIGHT);

    const returnData = {
      spawnX: this.transitionData.returnX ?? 4.2 * 32,
      spawnY: this.transitionData.returnY ?? 34.5 * 32,
      direction: this.transitionData.returnDirection || 'left',
    };

    this.map = new HimalayaInteriorMap(this, returnData);
    this.map.build();

    // Load Rocky's persisted outfit from StoryManager / transition payload
    const spawn = this.map.getSpawnPoint();
    const outfit = this.transitionData.outfit || storyManager.getOutfit();
    this.player = new Player(this, spawn.x, spawn.y, outfit, spawn.direction, 'indoor');
    this.npcs = [];

    // Mark flag that Rocky visited his hostel room/hall
    storyManager.setFlag('visited_himalaya_hall', true);

    // Collisions
    this.physics.add.collider(this.player, this.map.obstaclesGroup);

    // Camera
    const camera = this.cameras.main;
    camera.setBounds(0, 0, HIMALAYA_INT_WIDTH, HIMALAYA_INT_HEIGHT);
    camera.startFollow(this.player, true, 0.1, 0.1);
    camera.roundPixels = true;
    camera.setBackgroundColor('#12101a');
    camera.fadeIn(260, 0, 0, 0);

    // Mobile & Keyboard Input
    this.mobileControls = new MobileControls(this);
    this.inputManager = new InputManager(this, this.mobileControls);
    this.inputManager.init();

    // Interaction System with Choice & StoryManager support
    this.interactionSystem = new InteractionSystem(this, this.player, this.map, this.npcs, {
      onTransition: (transition) => this.handleSceneTransition(transition),
      mobileControls: this.mobileControls,
      story: storyManager,
    });

    // HUD
    this.hudSystem = new HUDSystem(this, this.map, this.player, this.npcs, {
      showMinimap: false,
      subtitle: 'Himalaya Hall • Boys Hostel',
      story: storyManager,
    });

    // Dynamic indoor time-of-day lighting & window sunbeams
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

    // Subtle ambient hostel student in Common Room (Rocky's room stays private)
    this.ambientSpawner = new AmbientNPCSpawner(this, 'HimalayaInteriorScene');

    this.unsubscribeStory = storyManager.subscribe((type, detail) => {
      if ((type === 'journal' || type === 'phone' || type === 'wardrobe') && this.player) {
        const paused = storyManager.isModalOpen() || this.interactionSystem?.isDialogueOpen;
        this.player.setFrozen(paused);
        if (this.mobileControls) {
          this.mobileControls.setDialogueActive(paused);
        }
      } else if (type === 'time' && detail?.rested && this.cameras?.main) {
        this.cameras.main.fadeIn(350, 0, 0, 0);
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

    // Handle keyboard choice navigation while dialogue choices are open
    if (this.interactionSystem.isDialogueOpen) {
      const nav = this.inputManager.getMenuNavJustDown();
      if (nav !== 0) {
        this.interactionSystem.handleChoiceNavigation(nav);
      }
    }

    const moveVector = this.inputManager.getMovementVector();
    this.player.update(moveVector, delta);

    if (this.inputManager.isActionJustDown()) {
      this.interactionSystem.handleAction();
    }

    this.interactionSystem.update();
    this.hudSystem.update();

    // Update Chapter 2 Quest objective when Rocky enters his room in Himalaya Hall
    if (
      this.hudSystem.currentZone === "Himalaya Hall — Rocky's Room" &&
      storyManager.getQuestStatus(CHAPTER_2_QUESTS.midnightProposal.id) === 'active' &&
      !storyManager.hasFlag('reached_rocky_room_ch2')
    ) {
      storyManager.setFlag('reached_rocky_room_ch2', true);
      storyManager.updateQuestStep(
        CHAPTER_2_QUESTS.midnightProposal.id,
        'Wait until Evening (rest at your bed if needed), then check your phone at the study desk.',
        0
      );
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
    if (this.ambientSpawner) {
      this.ambientSpawner.destroy();
      this.ambientSpawner = null;
    }
    this.player = null;
    this.npcs = [];
    this.map = null;
  }
}
