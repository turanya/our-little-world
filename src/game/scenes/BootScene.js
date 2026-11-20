import Phaser from 'phaser';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // Configure multi-touch support for mobile devices
    if (this.input && this.input.addPointer) {
      this.input.addPointer(2);
    }
  }

  create() {
    // Transition to the PreloadScene
    this.scene.start('PreloadScene');
  }
}
