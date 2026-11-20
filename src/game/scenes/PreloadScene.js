import Phaser from 'phaser';
import {
  PRELOAD_TASKS,
  computePreloadProgress,
} from '../assets/preloadManifest.js';

/**
 * PreloadScene renders a cozy pixel-art loading bar matching Our Little World's
 * palette while running each real procedural asset generation step cleanly
 * before transitioning into MainMenuScene.
 */
export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
    this.progressFill = null;
    this.statusText = null;
    this.percentText = null;
    this.stepTimer = null;
    this.barRect = null;
    this.isTransitioning = false;
  }

  create() {
    this.isTransitioning = false;
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor('#14121e');

    // Outer pixel-art border frame
    const frame = this.add.graphics();
    frame.fillStyle(0x161324, 1);
    frame.fillRect(0, 0, width, height);
    frame.lineStyle(1.5, 0x3d3554, 0.85);
    frame.strokeRect(6, 6, width - 12, height - 12);

    // Subtle corner accents matching MainMenuScene
    frame.fillStyle(0xe59866, 0.9);
    frame.fillRect(4, 4, 8, 2);
    frame.fillRect(4, 4, 2, 8);
    frame.fillRect(width - 12, 4, 8, 2);
    frame.fillRect(width - 6, 4, 2, 8);
    frame.fillRect(4, height - 6, 8, 2);
    frame.fillRect(4, height - 12, 2, 8);
    frame.fillRect(width - 12, height - 6, 8, 2);
    frame.fillRect(width - 6, height - 12, 2, 8);

    // Title
    this.add
      .text(width / 2, height / 2 - 44, 'OUR LITTLE WORLD', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '22px',
        color: '#fdf6e2',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height / 2 - 20, 'Preparing pixel-art campus assets...', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '10px',
        color: '#b7afc9',
      })
      .setOrigin(0.5);

    // Progress Bar Frame
    const barW = 280;
    const barH = 16;
    const barX = Math.round(width / 2 - barW / 2);
    const barY = Math.round(height / 2 + 6);
    this.barRect = { x: barX, y: barY, w: barW, h: barH };

    const barBg = this.add.graphics();
    barBg.fillStyle(0x0c0a14, 0.9);
    barBg.fillRoundedRect(barX - 2, barY - 2, barW + 4, barH + 4, 4);
    barBg.lineStyle(1.5, 0xe59866, 0.95);
    barBg.strokeRoundedRect(barX - 2, barY - 2, barW + 4, barH + 4, 4);

    this.progressFill = this.add.graphics();

    this.statusText = this.add
      .text(width / 2, barY + barH + 14, PRELOAD_TASKS[0]?.label || 'Loading...', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '9.5px',
        color: '#d6caa6',
      })
      .setOrigin(0.5);

    this.percentText = this.add
      .text(width / 2, barY + barH + 29, '0%', {
        fontFamily: '"Courier New", Courier, monospace',
        fontSize: '10px',
        color: '#fce068',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.renderProgress(0, PRELOAD_TASKS.length, PRELOAD_TASKS[0]?.label || 'Loading...');
    this.events.once('shutdown', this.handleShutdown, this);

    // Step through real asset generation tasks across frames so the bar visibly updates
    this.runTaskStep(0);
  }

  renderProgress(completed, total, label) {
    const progress = computePreloadProgress(completed, total);
    const { x, y, w, h } = this.barRect;

    if (this.progressFill) {
      this.progressFill.clear();
      const fillW = Math.round((w - 4) * progress.ratio);
      if (fillW > 0) {
        this.progressFill.fillStyle(0xe59866, 1);
        this.progressFill.fillRect(x + 2, y + 2, fillW, h - 4);
        this.progressFill.fillStyle(0xfce068, 0.7);
        this.progressFill.fillRect(x + 2, y + 2, fillW, 3);
      }
    }

    if (this.statusText && label) {
      this.statusText.setText(label);
    }
    if (this.percentText) {
      this.percentText.setText(`${progress.percent}%`);
    }
  }

  runTaskStep(index) {
    if (this.isTransitioning) return;

    if (index >= PRELOAD_TASKS.length) {
      this.renderProgress(PRELOAD_TASKS.length, PRELOAD_TASKS.length, 'Ready!');
      this.isTransitioning = true;
      this.stepTimer = this.time.delayedCall(120, () => {
        this.scene.start('MainMenuScene');
      });
      return;
    }

    const task = PRELOAD_TASKS[index];
    this.renderProgress(index, PRELOAD_TASKS.length, task.label);

    this.stepTimer = this.time.delayedCall(16, () => {
      task.run(this);
      this.renderProgress(index + 1, PRELOAD_TASKS.length, task.label);
      this.runTaskStep(index + 1);
    });
  }

  handleShutdown() {
    if (this.stepTimer) {
      this.stepTimer.remove(false);
      this.stepTimer = null;
    }
  }
}
