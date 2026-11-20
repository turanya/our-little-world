import Phaser from 'phaser';
import storyManager from '../systems/StoryManager.js';
import audioSystem from '../systems/AudioSystem.js';
import { ensureChapter1Initialized } from '../../data/storyChapter1.js';
import { ensureChapter2Unlocked } from '../../data/storyChapter2.js';
import { ensureChapter3Unlocked } from '../../data/storyChapter3.js';
import { ensureChapter4Unlocked } from '../../data/storyChapter4.js';
import { ALL_STORY_MEMORIES } from '../../data/memoryReplay.js';

/**
 * Pure helper evaluating Main Menu options from StoryManager state.
 * Exported for direct unit testing of Continue / New Journey UX.
 */
export function getMainMenuState(story) {
  const hasSave = Boolean(story && story.hasSavedGame && story.hasSavedGame());
  if (!hasSave) {
    return {
      hasSave: false,
      saveSummary: null,
      options: [
        { id: 'new_journey', label: 'NEW JOURNEY', requiresConfirmation: false },
      ],
    };
  }

  const chapter = story.getChapter();
  const memoryCount = story.getMemories().length;
  const totalMemories = ALL_STORY_MEMORIES.length;

  return {
    hasSave: true,
    saveSummary: `Saved: Chapter ${chapter.number} — ${chapter.title} • ${memoryCount}/${totalMemories} Memories`,
    options: [
      { id: 'continue', label: 'CONTINUE', requiresConfirmation: false },
      { id: 'new_journey', label: 'NEW JOURNEY', requiresConfirmation: true },
    ],
  };
}

/**
 * MainMenuScene introduces the title screen with safe Continue / New Journey
 * save management and explicit overwrite confirmation when a save exists.
 */
export default class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenuScene' });
    this.bgGraphics = null;
    this.menuState = null;
    this.selectedIndex = 0;
    this.confirmingNewJourney = false;
    this.confirmIndex = 1; // Defaults to CANCEL (1) to prevent accidental overwrite
    this.isStarting = false;
    this.buttonNodes = [];
    this.confirmContainer = null;
    this.confirmButtons = [];
    this.keyHandlers = [];
  }

  create() {
    this.isStarting = false;
    this.confirmingNewJourney = false;
    this.confirmIndex = 1;
    this.buttonNodes = [];
    this.confirmButtons = [];
    this.keyHandlers = [];

    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#14121e');

    this.bgGraphics = this.add.graphics();
    this.renderBackground(width, height);

    // Title & Subtitle
    this.add
      .text(width / 2, height / 2 - 86, 'OUR LITTLE WORLD', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '28px',
        color: '#fdf6e2',
        fontStyle: 'bold',
        align: 'center',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height / 2 - 56, 'BPUT Campus • CUPGS • Hanuman Vatika', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '12px',
        color: '#e59866',
        align: 'center',
      })
      .setOrigin(0.5);

    // Evaluate save presence without modifying existing save data
    this.menuState = getMainMenuState(storyManager);
    this.selectedIndex = 0;

    if (this.menuState.saveSummary) {
      this.add
        .text(width / 2, height / 2 - 30, this.menuState.saveSummary, {
          fontFamily: '"Courier New", Courier, monospace',
          fontSize: '10px',
          color: '#c7bede',
          backgroundColor: '#211c36cc',
          padding: { x: 8, y: 3 },
        })
        .setOrigin(0.5);
    }

    // Build primary menu buttons (Continue / New Journey)
    const startY = this.menuState.hasSave ? height / 2 + 12 : height / 2 + 24;
    this.menuState.options.forEach((opt, idx) => {
      const y = startY + idx * 40;
      const btn = this.createMenuButton(width / 2, y, 220, 30, opt.label, () => {
        this.selectedIndex = idx;
        this.refreshButtonVisuals();
        this.activateOption(opt);
      }, () => {
        if (this.confirmingNewJourney) return;
        this.selectedIndex = idx;
        this.refreshButtonVisuals();
      });
      this.buttonNodes.push({ ...btn, option: opt });
    });

    // Subtle footer hint
    this.add
      .text(width / 2, height - 22, '[W/S or Arrows] Select  |  [Enter / Space / Click] Confirm', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '9.5px',
        color: '#9e97b3',
      })
      .setOrigin(0.5);

    // Decorative shrubs flanking buttons
    this.add.image(width / 2 - 148, startY + 12, 'prop_shrub').setScale(0.85);
    this.add.image(width / 2 + 148, startY + 12, 'prop_shrub').setScale(0.85);

    // Build hidden overwrite confirmation dialog for New Journey when a save exists
    this.buildConfirmOverlay(width, height);
    this.refreshButtonVisuals();

    this.bindKeyboard();
    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', this.handleShutdown, this);
  }

  createMenuButton(cx, cy, w, h, label, onClick, onHover) {
    const container = this.add.container(cx, cy);
    const bg = this.add.graphics();
    const text = this.add
      .text(0, 0, label, {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '12px',
        color: '#fdf6e2',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const hit = this.add
      .zone(0, 0, w, h)
      .setInteractive({ useHandCursor: true });

    hit.on('pointerover', () => {
      if (onHover) onHover();
    });
    hit.on('pointerdown', () => {
      if (storyManager.isModalOpen()) return;
      onClick();
    });

    container.add([bg, text, hit]);
    return { container, bg, text, width: w, height: h, label };
  }

  buildConfirmOverlay(width, height) {
    this.confirmContainer = this.add.container(width / 2, height / 2).setDepth(200).setVisible(false);

    const dimmer = this.add.graphics();
    dimmer.fillStyle(0x0a0814, 0.84);
    dimmer.fillRect(-width / 2, -height / 2, width, height);

    const boxW = 360;
    const boxH = 148;
    const panel = this.add.graphics();
    panel.fillStyle(0x1f182d, 0.98);
    panel.fillRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 7);
    panel.lineStyle(2, 0xd95763, 1);
    panel.strokeRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 7);

    const title = this.add
      .text(0, -48, 'START A NEW JOURNEY?', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '13px',
        color: '#f7ccd0',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const desc = this.add
      .text(0, -14, 'Your existing saved chapters, quests, and memories will be erased. This cannot be undone.', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '10px',
        color: '#ded3c3',
        align: 'center',
        wordWrap: { width: boxW - 34 },
      })
      .setOrigin(0.5);

    const confirmBtn = this.createMenuButton(-82, 42, 148, 28, 'CONFIRM RESET', () => {
      this.startFreshJourney();
    }, () => {
      this.confirmIndex = 0;
      this.refreshConfirmVisuals();
    });

    const cancelBtn = this.createMenuButton(82, 42, 132, 28, 'CANCEL', () => {
      this.hideConfirmOverlay();
    }, () => {
      this.confirmIndex = 1;
      this.refreshConfirmVisuals();
    });

    this.confirmButtons = [confirmBtn, cancelBtn];
    this.confirmContainer.add([dimmer, panel, title, desc, confirmBtn.container, cancelBtn.container]);
    this.refreshConfirmVisuals();
  }

  refreshButtonVisuals() {
    this.buttonNodes.forEach((btn, idx) => {
      const selected = !this.confirmingNewJourney && idx === this.selectedIndex;
      btn.bg.clear();
      btn.bg.fillStyle(0x0b0914, 0.55);
      btn.bg.fillRoundedRect(-btn.width / 2 + 2, -btn.height / 2 + 2, btn.width, btn.height, 6);
      btn.bg.fillStyle(selected ? 0x3b3159 : 0x221d36, 0.96);
      btn.bg.fillRoundedRect(-btn.width / 2, -btn.height / 2, btn.width, btn.height, 6);
      btn.bg.lineStyle(1.8, selected ? 0xfce068 : 0x5c527a, 1);
      btn.bg.strokeRoundedRect(-btn.width / 2, -btn.height / 2, btn.width, btn.height, 6);

      btn.text.setText(selected ? `> ${btn.label} <` : btn.label);
      btn.text.setColor(selected ? '#fce068' : '#ded3c3');
    });
  }

  refreshConfirmVisuals() {
    this.confirmButtons.forEach((btn, idx) => {
      const selected = idx === this.confirmIndex;
      const isDanger = idx === 0;
      btn.bg.clear();
      btn.bg.fillStyle(isDanger ? (selected ? 0x8c2d38 : 0x5c2028) : (selected ? 0x3b3159 : 0x26213d), 0.98);
      btn.bg.fillRoundedRect(-btn.width / 2, -btn.height / 2, btn.width, btn.height, 5);
      btn.bg.lineStyle(1.8, selected ? 0xfce068 : (isDanger ? 0xd95763 : 0x6b5f91), 1);
      btn.bg.strokeRoundedRect(-btn.width / 2, -btn.height / 2, btn.width, btn.height, 5);
      btn.text.setColor(selected ? '#fce068' : '#fdf6e2');
    });
  }

  activateOption(opt) {
    if (!opt || this.isStarting) return;
    audioSystem.playDialogueBlip();

    if (opt.id === 'continue') {
      this.continueSavedJourney();
    } else if (opt.id === 'new_journey') {
      if (opt.requiresConfirmation) {
        this.showConfirmOverlay();
      } else {
        this.startFreshJourney();
      }
    }
  }

  showConfirmOverlay() {
    this.confirmingNewJourney = true;
    this.confirmIndex = 1; // Default safely to CANCEL
    this.confirmContainer.setVisible(true);
    this.refreshButtonVisuals();
    this.refreshConfirmVisuals();
  }

  hideConfirmOverlay() {
    audioSystem.playDialogueClose();
    this.confirmingNewJourney = false;
    this.confirmContainer.setVisible(false);
    this.refreshButtonVisuals();
  }

  continueSavedJourney() {
    if (this.isStarting) return;
    this.isStarting = true;
    // Safely upgrade older saves to newly unlocked chapters without losing progress
    ensureChapter1Initialized(storyManager);
    ensureChapter2Unlocked(storyManager);
    ensureChapter3Unlocked(storyManager);
    ensureChapter4Unlocked(storyManager);
    this.transitionToCampus();
  }

  startFreshJourney() {
    if (this.isStarting) return;
    this.isStarting = true;
    storyManager.reset();
    ensureChapter1Initialized(storyManager);
    this.transitionToCampus();
  }

  transitionToCampus() {
    audioSystem.playDoorTransition();
    this.cameras.main.fadeOut(280, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('CollegeScene');
    });
  }

  bindKeyboard() {
    const kb = this.input?.keyboard;
    if (!kb) return;

    const addKey = (evt, fn) => {
      const wrapped = () => {
        if (this.isStarting || storyManager.isModalOpen()) return;
        fn();
      };
      kb.on(evt, wrapped);
      this.keyHandlers.push({ evt, fn: wrapped });
    };

    const moveSelection = (dir) => {
      audioSystem.playDialogueBlip();
      if (this.confirmingNewJourney) {
        this.confirmIndex = (this.confirmIndex + dir + 2) % 2;
        this.refreshConfirmVisuals();
      } else if (this.buttonNodes.length > 1) {
        this.selectedIndex = (this.selectedIndex + dir + this.buttonNodes.length) % this.buttonNodes.length;
        this.refreshButtonVisuals();
      }
    };

    const confirmSelection = () => {
      if (this.confirmingNewJourney) {
        if (this.confirmIndex === 0) {
          this.startFreshJourney();
        } else {
          this.hideConfirmOverlay();
        }
      } else {
        const current = this.buttonNodes[this.selectedIndex];
        if (current) this.activateOption(current.option);
      }
    };

    addKey('keydown-UP', () => moveSelection(-1));
    addKey('keydown-W', () => moveSelection(-1));
    addKey('keydown-LEFT', () => moveSelection(-1));
    addKey('keydown-A', () => moveSelection(-1));
    addKey('keydown-DOWN', () => moveSelection(1));
    addKey('keydown-S', () => moveSelection(1));
    addKey('keydown-RIGHT', () => moveSelection(1));
    addKey('keydown-D', () => moveSelection(1));
    addKey('keydown-ENTER', confirmSelection);
    addKey('keydown-SPACE', confirmSelection);
    addKey('keydown-E', confirmSelection);
    addKey('keydown-ESC', () => {
      if (this.confirmingNewJourney) this.hideConfirmOverlay();
    });
  }

  renderBackground(width, height) {
    if (!this.bgGraphics) return;
    this.bgGraphics.clear();

    this.bgGraphics.fillStyle(0x161324, 1);
    this.bgGraphics.fillRect(0, 0, width, height);

    this.bgGraphics.lineStyle(1.5, 0x3d3554, 0.8);
    this.bgGraphics.strokeRect(6, 6, width - 12, height - 12);

    this.bgGraphics.fillStyle(0xe59866, 0.9);
    this.bgGraphics.fillRect(4, 4, 8, 2);
    this.bgGraphics.fillRect(4, 4, 2, 8);
    this.bgGraphics.fillRect(width - 12, 4, 8, 2);
    this.bgGraphics.fillRect(width - 6, 4, 2, 8);
    this.bgGraphics.fillRect(4, height - 6, 8, 2);
    this.bgGraphics.fillRect(4, height - 12, 2, 8);
    this.bgGraphics.fillRect(width - 12, height - 6, 8, 2);
    this.bgGraphics.fillRect(width - 6, height - 12, 2, 8);
  }

  handleResize(gameSize) {
    const { width, height } = gameSize;
    this.cameras.main.setSize(width, height);
    this.renderBackground(width, height);
  }

  handleShutdown() {
    const kb = this.input?.keyboard;
    if (kb) {
      this.keyHandlers.forEach(({ evt, fn }) => kb.off(evt, fn));
    }
    this.keyHandlers = [];
    if (this.scale) {
      this.scale.off('resize', this.handleResize, this);
    }
  }
}
