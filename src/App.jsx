import React, { useRef, useState, useEffect, useCallback } from 'react';
import GameCanvas from './components/GameCanvas';
import JournalModal from './components/JournalModal';
import PhoneMessengerModal from './components/PhoneMessengerModal';
import WardrobeModal from './components/WardrobeModal';
import storyManager from './game/systems/StoryManager';
import { registerServiceWorker } from './game/systems/pwaManager';
import './styles/index.css';

export default function App() {
  const phaserGameRef = useRef(null);
  const [applySwUpdate, setApplySwUpdate] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(() => storyManager.isModalOpen());

  useEffect(() => {
    // Purge any stored zoom values immediately so every session starts at standard 1.00x fit
    try {
      localStorage.removeItem('our_little_world_zoom_v1');
    } catch {}

    const unsubStory = storyManager.subscribe(() => {
      setIsModalOpen(storyManager.isModalOpen());
    });

    registerServiceWorker({
      onUpdateReady: (applyFn) => {
        setApplySwUpdate(() => applyFn);
      },
    });

    return () => {
      unsubStory();
    };
  }, []);

  const handleGameReady = useCallback((game) => {
    phaserGameRef.current = game;
  }, []);

  const restartCampusFromState = useCallback(() => {
    storyManager.closePhoneSession();
    const game = phaserGameRef.current;
    if (!game || !game.scene) return;

    // Stop any active scenes cleanly and restart CollegeScene from current StoryManager state
    const scenesToStop = [
      'MainMenuScene',
      'CollegeScene',
      'CupgsInteriorScene',
      'CanteenInteriorScene',
      'HimalayaInteriorScene',
      'HanumanVatikaScene',
      'PlutoneMallScene',
    ];
    scenesToStop.forEach((key) => {
      if (game.scene.isActive(key)) {
        game.scene.stop(key);
      }
    });
    game.scene.start('CollegeScene');
  }, []);

  return (
    <main className={`game-viewport ${isModalOpen ? 'has-active-modal' : ''}`}>
      <GameCanvas onGameReady={handleGameReady} />
      <JournalModal
        onResetWorld={restartCampusFromState}
        onRestoreBackup={restartCampusFromState}
      />
      <PhoneMessengerModal />
      <WardrobeModal />

      {applySwUpdate && (
        <div className="pwa-update-banner" role="status">
          <span>A newer version of Our Little World is ready.</span>
          <button
            type="button"
            className="pwa-update-btn"
            onClick={() => applySwUpdate()}
          >
            REFRESH
          </button>
          <button
            type="button"
            className="pwa-dismiss-btn"
            onClick={() => setApplySwUpdate(null)}
            aria-label="Dismiss update notice"
          >
            [X]
          </button>
        </div>
      )}
    </main>
  );
}
