import Phaser from 'phaser';
import audioSystem from './AudioSystem.js';
import storyManager from './StoryManager.js';

/**
 * InteractionSystem handles proximity detection, dynamic floating interact prompts,
 * NPC interactions with mutual facing, doorway scene transitions, choice-based
 * conditional dialogue via StoryManager, and MobileControls dialogue-lock syncing.
 */
export default class InteractionSystem {
  /**
   * @param {Phaser.Scene} scene
   * @param {Phaser.Physics.Arcade.Sprite} player
   * @param {object} map
   * @param {Array} [npcs=[]]
   * @param {object} [options={}]
   * @param {function} [options.onTransition]
   * @param {object} [options.mobileControls]
   * @param {object} [options.story] - StoryManager instance (defaults to singleton)
   */
  constructor(scene, player, map, npcs = [], options = {}) {
    this.scene = scene;
    this.player = player;
    this.map = map;
    this.npcs = [...npcs];
    this.onTransition = options.onTransition || null;
    this.mobileControls = options.mobileControls || null;
    this.story = options.story || storyManager;

    this.activeTarget = null;
    this.activeNPC = null;
    this.isDialogueOpen = false;
    this.currentDialogueIndex = 0;
    this.dialogueQueue = [];
    this.activeChoices = null;
    this.selectedChoiceIndex = 0;
    this.choiceButtons = [];
    this.lastPromptText = '';

    // Floating Interaction Badge for environmental objects & doorways
    this.promptContainer = this.scene.add.container(0, 0).setDepth(9999).setVisible(false);
    this.promptInner = this.scene.add.container(0, 0);
    this.promptContainer.add(this.promptInner);
    this.createPromptBadge();

    // Dialogue Overlay Box (pinned to screen viewport)
    this.dialogueContainer = this.scene.add.container(0, 0).setScrollFactor(0).setDepth(10000).setVisible(false);
    this.createDialogueBox();

    // Choice Menu Container (rendered cleanly above the dialogue box)
    this.choicesContainer = this.scene.add.container(0, 0).setScrollFactor(0).setDepth(10010).setVisible(false);

    // Setup bound pointer progression listener (removed cleanly in destroy())
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.scene.input.on('pointerdown', this.handlePointerDown);
  }

  registerNPC(npc) {
    if (!this.npcs.includes(npc)) {
      this.npcs.push(npc);
    }
  }

  createPromptBadge() {
    this.promptBg = this.scene.add.graphics();
    this.promptText = this.scene.add.text(0, -2, '[E] Inspect', {
      fontFamily: '"Courier New", Courier, monospace',
      fontSize: '10.5px',
      color: '#fdf6e2',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5);

    this.drawPromptBg(100, false);
    this.promptInner.add([this.promptBg, this.promptText]);

    this.promptTween = this.scene.tweens.add({
      targets: this.promptInner,
      y: -3,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  drawPromptBg(width, isDoorway = false) {
    const halfW = width / 2;
    this.promptBg.clear();
    this.promptBg.fillStyle(isDoorway ? 0x26213d : 0x1a162b, 0.94);
    this.promptBg.fillRoundedRect(-halfW, -13, width, 22, 6);
    this.promptBg.lineStyle(1.5, isDoorway ? 0xf2c14e : 0xe59866, 0.95);
    this.promptBg.strokeRoundedRect(-halfW, -13, width, 22, 6);
  }

  createDialogueBox() {
    const boxW = 560;
    const boxH = 92;
    const boxX = (640 - boxW) / 2;
    const boxY = 360 - boxH - 14;
    this.dialogueBoxRect = { x: boxX, y: boxY, w: boxW, h: boxH };

    const bg = this.scene.add.graphics();
    bg.fillStyle(0x0c0a14, 0.6);
    bg.fillRoundedRect(boxX + 2, boxY + 3, boxW, boxH, 8);
    bg.fillStyle(0x1d192b, 0.96);
    bg.fillRoundedRect(boxX, boxY, boxW, boxH, 8);
    bg.lineStyle(2, 0xe59866, 1);
    bg.strokeRoundedRect(boxX, boxY, boxW, boxH, 8);
    bg.lineStyle(1, 0x3d3554, 0.8);
    bg.strokeRoundedRect(boxX + 4, boxY + 4, boxW - 8, boxH - 8);

    this.dialogueTitle = this.scene.add.text(boxX + 16, boxY + 10, '', {
      fontFamily: '"Courier New", Courier, monospace',
      fontSize: '13px',
      color: '#f7eedb',
      fontStyle: 'bold',
    });

    this.dialogueBody = this.scene.add.text(boxX + 16, boxY + 32, '', {
      fontFamily: '"Courier New", Courier, monospace',
      fontSize: '11px',
      color: '#ded3c3',
      lineSpacing: 5,
      wordWrap: { width: boxW - 32 },
    });

    this.dialogueHint = this.scene.add.text(boxX + boxW - 16, boxY + boxH - 12, '', {
      fontFamily: '"Courier New", Courier, monospace',
      fontSize: '9.5px',
      color: '#e59866',
      align: 'right',
    }).setOrigin(1, 1);

    this.dialogueContainer.add([bg, this.dialogueTitle, this.dialogueBody, this.dialogueHint]);
  }

  handlePointerDown() {
    // When choices are visible, let the player tap a specific choice button instead of skipping
    if (this.isDialogueOpen && !this.activeChoices) {
      this.advanceDialogue();
    }
  }

  /**
   * Keyboard navigation for choice menus (-1 = up, +1 = down).
   */
  handleChoiceNavigation(deltaDir) {
    if (!this.isDialogueOpen || !this.activeChoices || deltaDir === 0) return;
    const count = this.activeChoices.length;
    this.selectedChoiceIndex = (this.selectedChoiceIndex + deltaDir + count) % count;
    audioSystem.playDialogueBlip();
    this.refreshChoiceHighlights();
  }

  update() {
    if (this.isDialogueOpen) return;

    let closestTarget = null;
    let closestDistance = Infinity;

    for (const npc of this.npcs) {
      if (!npc.active) continue;
      const dist = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);
      if (dist <= npc.interactionRadius && dist < closestDistance) {
        closestDistance = dist;
        closestTarget = { type: 'npc', data: npc };
      }
    }

    const nearbyMapItem = this.map.getNearbyInteractable(this.player.x, this.player.y);
    if (nearbyMapItem) {
      const dist = Math.hypot(this.player.x - nearbyMapItem.x, this.player.y - nearbyMapItem.y);
      if (dist < closestDistance) {
        closestDistance = dist;
        closestTarget = { type: 'map', data: nearbyMapItem };
      }
    }

    this.activeTarget = closestTarget;

    if (closestTarget) {
      if (closestTarget.type === 'npc') {
        const npc = closestTarget.data;
        if (npc.indicator) {
          npc.indicator.setVisible(true);
        }
        this.promptContainer.setVisible(false);
      } else {
        const item = closestTarget.data;
        const label = `[E] ${item.prompt}`;
        if (label !== this.lastPromptText) {
          this.lastPromptText = label;
          this.promptText.setText(label);
          const dynamicWidth = Math.max(96, this.promptText.width + 20);
          this.drawPromptBg(dynamicWidth, Boolean(item.transition));
        }
        this.promptContainer.setPosition(item.x, item.y - 26);
        this.promptContainer.setVisible(true);
        this.hideAllNPCIndicators();
      }
    } else {
      this.promptContainer.setVisible(false);
      this.hideAllNPCIndicators();
    }
  }

  hideAllNPCIndicators() {
    for (const npc of this.npcs) {
      if (npc.indicator) {
        npc.indicator.setVisible(false);
      }
    }
  }

  handleAction() {
    if (this.isDialogueOpen) {
      if (this.activeChoices) {
        this.selectChoice(this.selectedChoiceIndex);
      } else {
        this.advanceDialogue();
      }
      return;
    }

    if (!this.activeTarget) return;

    if (this.activeTarget.type === 'npc') {
      this.openNPCDialogue(this.activeTarget.data);
    } else if (this.activeTarget.type === 'map') {
      const item = this.activeTarget.data;
      if (item.transition && this.onTransition) {
        this.promptContainer.setVisible(false);
        this.hideAllNPCIndicators();
        audioSystem.playDoorTransition();
        this.onTransition(item.transition);
      } else if (typeof item.onInteract === 'function') {
        this.promptContainer.setVisible(false);
        this.hideAllNPCIndicators();
        item.onInteract(this.story, this.player, this);
      } else {
        this.openMapDialogue(item);
      }
    }
  }

  openNPCDialogue(npc) {
    const rawLines = typeof npc.getDialogueForStory === 'function'
      ? npc.getDialogueForStory(this.story)
      : npc.getCurrentDialogue();

    const resolved = this.story.resolveDialogue(rawLines);
    if (resolved.length === 0) return;

    this.isDialogueOpen = true;
    this.activeNPC = npc;

    this.player.setFrozen(true);
    npc.setTalking(true);
    if (this.mobileControls) this.mobileControls.setDialogueActive(true);

    npc.faceTarget(this.player.x, this.player.y);
    this.facePlayerTowards(npc.x, npc.y);

    this.hideAllNPCIndicators();
    this.promptContainer.setVisible(false);

    this.defaultSpeakerTitle = npc.displayName;
    this.dialogueQueue = resolved;
    this.currentDialogueIndex = 0;

    audioSystem.playDialogueOpen();
    this.renderCurrentDialoguePage();
    this.dialogueContainer.setVisible(true);
  }

  openMapDialogue(item) {
    const rawLines = typeof item.getDialogue === 'function'
      ? item.getDialogue(this.story, this.player)
      : item.dialogue;

    const resolved = this.story.resolveDialogue(rawLines);
    if (resolved.length === 0) return;

    this.isDialogueOpen = true;
    this.activeNPC = null;
    this.player.setFrozen(true);
    if (this.mobileControls) this.mobileControls.setDialogueActive(true);

    this.promptContainer.setVisible(false);
    this.hideAllNPCIndicators();

    this.defaultSpeakerTitle = item.title;
    this.dialogueQueue = resolved;
    this.currentDialogueIndex = 0;

    audioSystem.playDialogueOpen();
    this.renderCurrentDialoguePage();
    this.dialogueContainer.setVisible(true);
  }

  facePlayerTowards(targetX, targetY) {
    const dx = targetX - this.player.x;
    const dy = targetY - this.player.y;
    let direction = 'down';

    if (Math.abs(dx) > Math.abs(dy)) {
      direction = dx > 0 ? 'right' : 'left';
    } else {
      direction = dy > 0 ? 'down' : 'up';
    }

    this.player.currentDirection = direction;
    const prefix = this.player.animPrefix || 'rocky';
    this.player.play(`${prefix}-idle-${direction}`, true);
  }

  renderCurrentDialoguePage() {
    this.clearChoiceUI();

    const page = this.dialogueQueue[this.currentDialogueIndex];
    if (!page) {
      this.closeDialogue();
      return;
    }

    // Apply any page-entry story hooks
    if (page.setFlags) {
      Object.entries(page.setFlags).forEach(([k, v]) => this.story.setFlag(k, v));
    }
    if (page.onEnter) {
      page.onEnter(this.story, this.player);
    }

    this.dialogueTitle.setText(page.speaker || this.defaultSpeakerTitle || '');
    this.dialogueBody.setText(page.text || '');

    if (page.choices && page.choices.length > 0) {
      this.activeChoices = page.choices;
      this.selectedChoiceIndex = 0;
      this.dialogueHint.setText('[W/S or Tap] Choose | [E / Enter] Confirm');
      this.renderChoices(page.choices);
    } else {
      this.activeChoices = null;
      const isLastPage = this.currentDialogueIndex >= this.dialogueQueue.length - 1;
      this.dialogueHint.setText(
        isLastPage ? '[Space / Enter / E / Tap to close]' : '[Space / Enter / E / Tap for next]'
      );
    }
  }

  renderChoices(choices) {
    const { x: boxX, y: boxY, w: boxW } = this.dialogueBoxRect;
    const btnH = 26;
    const gap = 6;
    const btnW = Math.min(340, boxW - 24);
    const startX = boxX + boxW - btnW;
    const totalH = choices.length * btnH + (choices.length - 1) * gap;
    const startY = boxY - totalH - 10;

    choices.forEach((choice, idx) => {
      const y = startY + idx * (btnH + gap);
      const btnContainer = this.scene.add.container(startX, y);
      const bg = this.scene.add.graphics();
      const labelText = this.scene.add.text(12, btnH / 2, `> ${choice.label}`, {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '10.5px',
        color: '#fdf6e2',
        fontStyle: 'bold',
      }).setOrigin(0, 0.5);

      const hit = this.scene.add
        .zone(btnW / 2, btnH / 2, btnW, btnH)
        .setInteractive({ useHandCursor: true });

      hit.on('pointerover', () => {
        if (this.selectedChoiceIndex !== idx) {
          this.selectedChoiceIndex = idx;
          this.refreshChoiceHighlights();
        }
      });

      hit.on('pointerdown', (pointer, lx, ly, event) => {
        if (event && event.stopPropagation) {
          event.stopPropagation();
        }
        this.selectChoice(idx);
      });

      btnContainer.add([bg, labelText, hit]);
      this.choicesContainer.add(btnContainer);
      this.choiceButtons.push({ bg, labelText, width: btnW, height: btnH, label: choice.label });
    });

    this.choicesContainer.setVisible(true);
    this.refreshChoiceHighlights();
  }

  refreshChoiceHighlights() {
    this.choiceButtons.forEach((btn, idx) => {
      const selected = idx === this.selectedChoiceIndex;
      btn.bg.clear();
      btn.bg.fillStyle(0x0c0a14, 0.55);
      btn.bg.fillRoundedRect(2, 2, btn.width, btn.height, 6);
      btn.bg.fillStyle(selected ? 0x3b3257 : 0x1a162b, 0.96);
      btn.bg.fillRoundedRect(0, 0, btn.width, btn.height, 6);
      btn.bg.lineStyle(1.5, selected ? 0xfce068 : 0x5c527a, 1);
      btn.bg.strokeRoundedRect(0, 0, btn.width, btn.height, 6);

      btn.labelText.setText(selected ? `> ${btn.label}` : `  ${btn.label}`);
      btn.labelText.setColor(selected ? '#fce068' : '#ded3c3');
    });
  }

  selectChoice(index) {
    if (!this.activeChoices || !this.activeChoices[index]) return;
    const chosen = this.activeChoices[index];
    this.clearChoiceUI();

    audioSystem.playDialogueBlip();

    // Apply story flags, quests, and optional callbacks (e.g., wardrobe outfit change)
    const followUpPages = this.story.applyChoiceEffects(chosen);

    if (chosen.transition && this.onTransition) {
      this.closeDialogue();
      audioSystem.playDoorTransition();
      this.onTransition(chosen.transition);
      return;
    }

    if (followUpPages.length > 0) {
      // Splice follow-up pages right after current page and advance to them
      this.dialogueQueue.splice(this.currentDialogueIndex + 1, 0, ...followUpPages);
      this.currentDialogueIndex++;
      this.renderCurrentDialoguePage();
    } else {
      this.advanceDialogue();
    }
  }

  clearChoiceUI() {
    this.activeChoices = null;
    this.choiceButtons = [];
    if (this.choicesContainer) {
      this.choicesContainer.removeAll(true);
      this.choicesContainer.setVisible(false);
    }
  }

  advanceDialogue() {
    this.currentDialogueIndex++;
    if (this.currentDialogueIndex < this.dialogueQueue.length) {
      audioSystem.playDialogueBlip();
      this.renderCurrentDialoguePage();
    } else {
      this.closeDialogue();
    }
  }

  closeDialogue() {
    this.clearChoiceUI();
    this.isDialogueOpen = false;
    this.dialogueContainer.setVisible(false);
    audioSystem.playDialogueClose();

    const modalOpen = this.story?.isModalOpen ? this.story.isModalOpen() : false;
    this.player.setFrozen(modalOpen);
    if (this.mobileControls) this.mobileControls.setDialogueActive(modalOpen);

    if (this.activeNPC) {
      this.activeNPC.setTalking(false);
      this.activeNPC = null;
    }
  }

  destroy() {
    this.clearChoiceUI();
    if (this.scene?.input) {
      this.scene.input.off('pointerdown', this.handlePointerDown);
    }
    if (this.promptTween) {
      this.promptTween.stop();
      this.promptTween = null;
    }
    if (this.promptContainer) {
      this.promptContainer.destroy();
      this.promptContainer = null;
    }
    if (this.dialogueContainer) {
      this.dialogueContainer.destroy();
      this.dialogueContainer = null;
    }
    if (this.choicesContainer) {
      this.choicesContainer.destroy();
      this.choicesContainer = null;
    }
    this.activeTarget = null;
    this.activeNPC = null;
    this.mobileControls = null;
  }
}
