import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { createGameConfig } from '../game/config/gameConfig';

/**
 * GameCanvas component handles the lifecycle of the Phaser 3 game instance
 * within React, guaranteeing safe mounting, clean destruction, and prevention
 * of duplicate instances in React 18 development mode (StrictMode).
 */
export default function GameCanvas({ onGameReady }) {
  const containerRef = useRef(null);
  const gameRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Guard against duplicate instantiation (e.g. during React 18 StrictMode double-mounting)
    if (!gameRef.current) {
      const config = createGameConfig(containerRef.current);
      const game = new Phaser.Game(config);
      gameRef.current = game;

      if (typeof window !== 'undefined') {
        window.__PHASER_GAME__ = game;
      }

      if (onGameReady) {
        onGameReady(game);
      }
    }

    return () => {
      if (typeof window !== 'undefined' && window.__PHASER_GAME__ === gameRef.current) {
        window.__PHASER_GAME__ = null;
      }
      if (gameRef.current) {
        // Destroy the game instance and remove the canvas cleanly
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, [onGameReady]);

  return (
    <div
      ref={containerRef}
      id="game-container"
      className="game-canvas-container"
      tabIndex={0}
      aria-label="Our Little World Game Viewport"
    />
  );
}
