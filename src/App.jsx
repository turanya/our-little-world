import React, { useRef, useState, useEffect, useCallback } from 'react';
import GameCanvas from './components/GameCanvas';
import JournalModal from './components/JournalModal';
import PhoneMessengerModal from './components/PhoneMessengerModal';
import storyManager from './game/systems/StoryManager';
import { registerServiceWorker } from './game/systems/pwaManager';
import './styles/index.css';

export default function App() {
  const phaserGameRef = useRef(null);
  const [applySwUpdate, setApplySwUpdate] = useState(null);

  useEffect(() => {
    // Purge any stale < 1.0 zoom values from previous sessions immediately
    try {
      const raw = localStorage.getItem('our_little_world_zoom_v1');
      if (raw && (parseFloat(raw) < 1.0 || parseFloat(raw) > 2.0)) {
        localStorage.removeItem('our_little_world_zoom_v1');
      }
    } catch {}

    registerServiceWorker({
      onUpdateReady: (applyFn) => {
        setApplySwUpdate(() => applyFn);
      },
    });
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
    ];
    scenesToStop.forEach((key) => {
      if (game.scene.isActive(key)) {
        game.scene.stop(key);
      }
    });
    game.scene.start('CollegeScene');
  }, []);

  return (
    <main className="game-viewport">
      <GameCanvas onGameReady={handleGameReady} />
      <JournalModal
        onResetWorld={restartCampusFromState}
        onRestoreBackup={restartCampusFromState}
      />
      <PhoneMessengerModal />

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
