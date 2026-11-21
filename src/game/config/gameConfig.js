import Phaser from 'phaser';
import BootScene from '../scenes/BootScene.js';
import PreloadScene from '../scenes/PreloadScene.js';
import MainMenuScene from '../scenes/MainMenuScene.js';
import CollegeScene from '../scenes/CollegeScene.js';
import CupgsInteriorScene from '../scenes/CupgsInteriorScene.js';
import CanteenInteriorScene from '../scenes/CanteenInteriorScene.js';
import HimalayaInteriorScene from '../scenes/HimalayaInteriorScene.js';
import HanumanVatikaScene from '../scenes/HanumanVatikaScene.js';
import PlutoneMallScene from '../scenes/PlutoneMallScene.js';

// Fixed logical game resolution (standard 16:9 pixel-art resolution)
// 640x360 provides crisp integer scaling to 720p (2x), 1080p (3x), 1440p (4x), and 4K (6x)
export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;

/**
 * Creates the Phaser 3 configuration object for Our Little World.
 * Configured specifically for 2D pixel-art rendering, responsive scaling,
 * and multi-device input handling.
 *
 * @param {HTMLElement|string} parentContainer - DOM element or container ID
 * @returns {Phaser.Types.Core.GameConfig}
 */
export const createGameConfig = (parentContainer) => ({
  type: Phaser.AUTO,
  parent: parentContainer,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#14121e',
  pixelArt: true,
  roundPixels: true,
  render: {
    pixelArt: true,
    antialias: false,
    antialiasGL: false,
    roundPixels: true,
    powerPreference: 'high-performance',
    clearBeforeRender: true,
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 }, // Top-down 2D RPG
      debug: false,
    },
  },
  input: {
    keyboard: true,
    touch: {
      capture: true,
    },
    activePointers: 3, // Enable multi-touch support for touch gestures and virtual controls
  },
  scene: [
    BootScene,
    PreloadScene,
    MainMenuScene,
    CollegeScene,
    CupgsInteriorScene,
    CanteenInteriorScene,
    HimalayaInteriorScene,
    HanumanVatikaScene,
    PlutoneMallScene,
  ],
});
