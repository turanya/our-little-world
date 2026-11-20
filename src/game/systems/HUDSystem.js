import Phaser from 'phaser';
import audioSystem from './AudioSystem.js';
import storyManager from './StoryManager.js';
import {
  BPUT_MAP_CONFIG,
  BPUT_ROADS,
  BPUT_BUILDINGS,
  BPUT_PARK_ZONES,
} from '../world/bputCampusData.js';

/**
 * HUDSystem renders the fixed on-screen user interface:
 * - Current campus/interior location banner with smooth transitions
 * - Compact active quest objective tracker synced with StoryManager
 * - Movement, interaction, Journal [J], minimap [M], and sound [N] controls hint
 * - Toggleable live pixel-art BPUT campus minimap (outdoor mode)
 */
export default class HUDSystem {
  constructor(scene, map, player, npcs = [], options = {}) {
    this.scene = scene;
    this.map = map;
    this.player = player;
    this.npcs = npcs;
    this.showMinimap = options.showMinimap !== false;
    this.subtitle = options.subtitle || 'BPUT Campus • Chhend, Rourkela';
    this.story = options.story || storyManager;

    this.currentZone = '';
    this.isMinimapVisible = this.showMinimap;
    this.hudContainer = this.scene.add.container(0, 0).setScrollFactor(0).setDepth(9000);

    this.handleToggleMinimap = this.handleToggleMinimap.bind(this);
    this.handleToggleMute = this.handleToggleMute.bind(this);

    this.createLocationBadge();
    this.createQuestTracker();
    this.createControlsHint();
    if (this.showMinimap) {
      this.createCampusMinimap();
    }
    this.bindHotkeys();

    this.unsubscribeStory = this.story.subscribe((type) => {
      this.refreshQuestTracker();
      if (type === 'time' || type === 'reset') {
        this.refreshSubtitle();
      }
      if (type === 'walk_together' || type === 'flag' || type === 'reset') {
        this.refreshControlsHint();
      }
    });
    this.refreshSubtitle();
    this.refreshQuestTracker();
  }

  formatPeriodLabel() {
    const p = this.story?.getTimePeriod ? this.story.getTimePeriod() : 'morning';
    return p.charAt(0).toUpperCase() + p.slice(1);
  }

  refreshSubtitle() {
    if (!this.subText) return;
    this.subText.setText(`${this.subtitle} • ${this.formatPeriodLabel()}`);
    if (this.locationText) {
      const measuredWidth = Math.max(220, this.locationText.width + 26, this.subText.width + 26);
      this.drawBadgeBackground(measuredWidth, 36);
    }
  }

  createLocationBadge() {
    this.badgeContainer = this.scene.add.container(14, 12);

    this.badgeBg = this.scene.add.graphics();
    this.drawBadgeBackground(230, 36);

    this.locationText = this.scene.add.text(12, 6, 'CUPGS Campus', {
      fontFamily: '"Courier New", Courier, monospace',
      fontSize: '11.5px',
      color: '#fdf6e2',
      fontStyle: 'bold',
    });

    this.subText = this.scene.add.text(12, 20, this.subtitle, {
      fontFamily: '"Courier New", Courier, monospace',
      fontSize: '8.5px',
      color: '#a79fb8',
    });

    this.badgeContainer.add([this.badgeBg, this.locationText, this.subText]);
    this.hudContainer.add(this.badgeContainer);
  }

  drawBadgeBackground(width, height) {
    this.badgeBg.clear();
    this.badgeBg.fillStyle(0x0c0a14, 0.45);
    this.badgeBg.fillRoundedRect(2, 2, width, height, 6);

    this.badgeBg.fillStyle(0x1a162b, 0.92);
    this.badgeBg.fillRoundedRect(0, 0, width, height, 6);

    this.badgeBg.lineStyle(1.5, 0x4a4266, 0.9);
    this.badgeBg.strokeRoundedRect(0, 0, width, height, 6);

    this.badgeBg.fillStyle(0xe59866, 1);
    this.badgeBg.fillRoundedRect(0, 0, 4, height, { tl: 6, bl: 6, tr: 0, br: 0 });
  }

  /**
   * Compact active quest objective pill underneath the location banner.
   */
  createQuestTracker() {
    this.questContainer = this.scene.add.container(14, 53);
    this.questBg = this.scene.add.graphics();
    this.questText = this.scene.add.text(10, 5, '', {
      fontFamily: '"Courier New", Courier, monospace',
      fontSize: '8.5px',
      color: '#f2dec2',
      wordWrap: { width: 258 },
    });

    this.questContainer.add([this.questBg, this.questText]);
    this.hudContainer.add(this.questContainer);
  }

  refreshQuestTracker() {
    if (!this.questContainer || !this.questText) return;
    const activeQuests = this.story.getActiveQuests();

    if (activeQuests.length === 0) {
      const ch4Done = this.story.hasFlag('chapter_4_completed');
      const ch3Done = this.story.hasFlag('chapter_3_completed');
      const ch2Done = this.story.hasFlag('chapter_2_completed');
      const ch1Done = this.story.hasFlag('chapter_1_completed');
      if (ch4Done) {
        this.questText.setText('Ch.1–4 Complete! Open [J] Journal & Scrapbook to replay memories.');
      } else if (ch3Done) {
        this.questText.setText('Ch.3 Complete (June 5, 2023)! Open [J] Journal to replay memories.');
      } else if (ch2Done) {
        this.questText.setText('Ch.2 Complete! Open [J] Journal to replay memories.');
      } else if (ch1Done) {
        this.questText.setText('Ch.1 Complete! Open [J] Journal to view memories.');
      } else {
        this.questContainer.setVisible(false);
        return;
      }
    } else {
      const q = activeQuests[0];
      this.questText.setText(`GOAL: ${q.step}`);
    }

    const w = Math.min(280, Math.max(170, this.questText.width + 18));
    const h = Math.max(20, this.questText.height + 10);

    this.questBg.clear();
    this.questBg.fillStyle(0x1a162b, 0.82);
    this.questBg.fillRoundedRect(0, 0, w, h, 5);
    this.questBg.lineStyle(1, 0x4a4266, 0.8);
    this.questBg.strokeRoundedRect(0, 0, w, h, 5);
    this.questBg.fillStyle(0x68b77b, 1);
    this.questBg.fillRoundedRect(0, 0, 3, h, { tl: 5, bl: 5, tr: 0, br: 0 });
    this.questContainer.setVisible(true);
  }

  createControlsHint() {
    this.hintContainer = this.scene.add.container(640 - 14, 12);
    this.hintBg = this.scene.add.graphics();
    this.hintText = this.scene.add.text(-130, 11, '', {
      fontFamily: '"Courier New", Courier, monospace',
      fontSize: '8.5px',
      color: '#d6caa6',
      align: 'center',
    }).setOrigin(0.5);

    this.hintContainer.add([this.hintBg, this.hintText]);
    this.hudContainer.add(this.hintContainer);
    this.refreshControlsHint();
  }

  refreshControlsHint() {
    const sfxLabel = audioSystem.muted ? '[N] SFX:OFF' : '[N] SFX:ON';
    const walkTag = this.story?.isWalkTogetherActive && this.story.isWalkTogetherActive()
      ? ' | [F] End Walk'
      : '';
    const label = this.showMinimap
      ? `[WASD] Move | [E] Act | [J] Journal | [M] Map | ${sfxLabel}${walkTag}`
      : `[WASD] Move | [E] Act | [J] Journal | ${sfxLabel}${walkTag}`;

    this.hintText.setText(label);
    const w = Math.max(220, this.hintText.width + 16);
    this.hintText.setX(-w / 2);

    this.hintBg.clear();
    this.hintBg.fillStyle(0x1a162b, 0.86);
    this.hintBg.fillRoundedRect(-w, 0, w, 22, 6);
    this.hintBg.lineStyle(1, 0x3d3554, 0.85);
    this.hintBg.strokeRoundedRect(-w, 0, w, 22, 6);
  }

  createCampusMinimap() {
    const mapScale = 1.25;
    const mapW = Math.round(BPUT_MAP_CONFIG.cols * mapScale);
    const mapH = Math.round(BPUT_MAP_CONFIG.rows * mapScale);
    const pad = 4;

    this.minimapScale = mapScale;
    this.minimapDims = { mapW, mapH, pad };
    this.minimapContainer = this.scene.add.container(
      640 - mapW - pad * 2 - 12,
      360 - mapH - pad * 2 - 12
    );

    const staticGfx = this.scene.add.graphics();
    staticGfx.fillStyle(0x14121e, 0.88);
    staticGfx.fillRoundedRect(0, 0, mapW + pad * 2, mapH + pad * 2, 5);
    staticGfx.lineStyle(1.5, 0x4a4266, 0.95);
    staticGfx.strokeRoundedRect(0, 0, mapW + pad * 2, mapH + pad * 2, 5);

    staticGfx.fillStyle(0x28451e, 0.9);
    staticGfx.fillRect(pad, pad, mapW, mapH);

    staticGfx.fillStyle(0x477d32, 1);
    BPUT_PARK_ZONES.forEach((z) => {
      staticGfx.fillRect(
        pad + z.col * mapScale,
        pad + z.row * mapScale,
        z.w * mapScale,
        z.h * mapScale
      );
    });

    staticGfx.fillStyle(0x707582, 1);
    BPUT_ROADS.forEach((r) => {
      staticGfx.fillRect(
        pad + r.col * mapScale,
        pad + r.row * mapScale,
        Math.max(1.5, r.w * mapScale),
        Math.max(1.5, r.h * mapScale)
      );
    });

    BPUT_BUILDINGS.forEach((b) => {
      staticGfx.fillStyle(b.minimapColor || 0x8a7d6d, 1);
      staticGfx.fillRect(
        pad + b.col * mapScale,
        pad + b.row * mapScale,
        b.w * mapScale,
        b.h * mapScale
      );
    });

    this.minimapMarkers = this.scene.add.graphics();
    this.minimapPad = pad;

    const title = this.scene.add.text(pad + 2, -11, 'BPUT MAP [M]', {
      fontFamily: '"Courier New", Courier, monospace',
      fontSize: '8px',
      color: '#d6caa6',
      backgroundColor: '#14121ecc',
      padding: { x: 3, y: 1 },
    });

    this.minimapContainer.add([staticGfx, this.minimapMarkers, title]);
    this.hudContainer.add(this.minimapContainer);
  }

  bindHotkeys() {
    const kb = this.scene.input?.keyboard;
    if (!kb) return;
    if (this.showMinimap) {
      kb.on('keydown-M', this.handleToggleMinimap);
    }
    kb.on('keydown-N', this.handleToggleMute);
  }

  handleToggleMinimap() {
    if (this.story.isModalOpen() || !this.minimapContainer) return;
    this.isMinimapVisible = !this.isMinimapVisible;
    this.minimapContainer.setVisible(this.isMinimapVisible);
  }

  handleToggleMute() {
    if (this.story.isModalOpen()) return;
    audioSystem.toggleMute();
    this.refreshControlsHint();
  }

  setMobileControlsVisible(isVisible) {
    if (!this.minimapContainer || !this.minimapDims) return;
    const { mapW, mapH, pad } = this.minimapDims;
    const x = 640 - mapW - pad * 2 - 12;
    const y = isVisible ? 50 : 360 - mapH - pad * 2 - 12;
    this.minimapContainer.setPosition(x, y);
  }

  update() {
    const newZone = this.map.getZoneAt(this.player.x, this.player.y);

    if (newZone !== this.currentZone) {
      this.currentZone = newZone;
      this.onZoneChanged(newZone);
    }

    if (this.showMinimap && this.isMinimapVisible && this.minimapMarkers) {
      const ts = BPUT_MAP_CONFIG.tileSize;
      const s = this.minimapScale;
      const p = this.minimapPad;

      this.minimapMarkers.clear();

      // NPC markers (Anya in soft pink)
      this.minimapMarkers.fillStyle(0xf28db2, 1);
      for (const npc of this.npcs) {
        if (!npc.active) continue;
        const nx = p + (npc.x / ts) * s;
        const ny = p + (npc.y / ts) * s;
        this.minimapMarkers.fillCircle(nx, ny, 2.2);
      }

      // Rocky (Player) marker in bright gold
      const px = p + (this.player.x / ts) * s;
      const py = p + (this.player.y / ts) * s;
      this.minimapMarkers.fillStyle(0x12101a, 1);
      this.minimapMarkers.fillCircle(px, py, 3.2);
      this.minimapMarkers.fillStyle(0xfce068, 1);
      this.minimapMarkers.fillCircle(px, py, 2.2);
    }
  }

  onZoneChanged(zoneName) {
    this.locationText.setText(zoneName);

    const measuredWidth = Math.max(
      220,
      this.locationText.width + 26,
      this.subText ? this.subText.width + 26 : 0
    );
    this.drawBadgeBackground(measuredWidth, 36);

    this.scene.tweens.killTweensOf(this.badgeContainer);
    this.badgeContainer.setAlpha(0.6);
    this.badgeContainer.y = 7;

    this.scene.tweens.add({
      targets: this.badgeContainer,
      alpha: 1,
      y: 12,
      duration: 320,
      ease: 'Back.easeOut',
    });
  }

  destroy() {
    if (this.unsubscribeStory) {
      this.unsubscribeStory();
      this.unsubscribeStory = null;
    }
    const kb = this.scene.input?.keyboard;
    if (kb) {
      kb.off('keydown-M', this.handleToggleMinimap);
      kb.off('keydown-N', this.handleToggleMute);
    }
    if (this.hudContainer) {
      this.hudContainer.destroy();
      this.hudContainer = null;
    }
  }
}
