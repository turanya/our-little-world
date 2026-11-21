import React, { useEffect, useState, useCallback } from 'react';
import storyManager from '../game/systems/StoryManager.js';
import npcScheduleSystem from '../game/systems/NPCScheduleSystem.js';
import audioSystem from '../game/systems/AudioSystem.js';
import scrapbookStorage, { SCRAPBOOK_PHOTO_SLOTS } from '../game/systems/ScrapbookStorage.js';
import {
  createBackupPayload,
  validateBackupInput,
  applyBackupRestore,
} from '../game/systems/BackupManager.js';
import { ensureChapter1Initialized } from '../data/storyChapter1.js';
import { ensureChapter2Unlocked } from '../data/storyChapter2.js';
import { ensureChapter3Unlocked } from '../data/storyChapter3.js';
import { ensureChapter4Unlocked } from '../data/storyChapter4.js';
import { ensureChapter5Unlocked } from '../data/storyChapter5.js';
import {
  ALL_STORY_MEMORIES,
  RELATIONSHIP_TIMELINE_ENTRIES,
  buildReadOnlyReplayPages,
  applyReadOnlyReplayChoice,
} from '../data/memoryReplay.js';

const CHAPTER_1_MEMORY_ITEMS = ALL_STORY_MEMORIES.filter((m) => m.chapterNumber === 1);
const CHAPTER_2_MEMORY_ITEMS = ALL_STORY_MEMORIES.filter((m) => m.chapterNumber === 2);
const CHAPTER_3_MEMORY_ITEMS = ALL_STORY_MEMORIES.filter((m) => m.chapterNumber === 3);
const CHAPTER_4_MEMORY_ITEMS = ALL_STORY_MEMORIES.filter((m) => m.chapterNumber === 4);
const CHAPTER_5_MEMORY_ITEMS = ALL_STORY_MEMORIES.filter((m) => m.chapterNumber === 5);

function formatTimePeriod(period) {
  if (!period) return 'Morning';
  return period.charAt(0).toUpperCase() + period.slice(1);
}

function formatSavedTime(iso) {
  if (!iso) return 'Not saved yet';
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return 'Saved';
  }
}

/**
 * Downscales a user-chosen image file gently so it stores cleanly in localStorage.
 */
function compressUserPhotoFile(file, maxEdge = 640) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        } catch {
          resolve(reader.result);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * JournalModal renders the pixel-art In-Game Journal overlay ([J] key or tap button).
 * Displays current chapter & description, active/completed quests with objectives,
 * collected story memories across Chapters 1–5 with side-effect-free Memory Replay,
 * Relationship Timeline & optional Personal Photo Scrapbook, Save Progress, and confirmed Reset.
 */
export default function JournalModal({ onResetWorld, onRestoreBackup }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('quests'); // 'quests' | 'memories' | 'scrapbook' | 'system'
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusToast, setStatusToast] = useState('');
  const [backupToast, setBackupToast] = useState('');
  const [backupError, setBackupError] = useState('');
  const [pendingImport, setPendingImport] = useState(null); // validated backup preview | null
  const [scrapbookToast, setScrapbookToast] = useState('');
  const [scrapbookPhotos, setScrapbookPhotos] = useState(() => scrapbookStorage.loadAll());
  const [replayState, setReplayState] = useState(null); // { memory, queue, index } | null
  const [, setVersionTick] = useState(0);

  const syncUnlocks = useCallback(() => {
    ensureChapter2Unlocked(storyManager);
    ensureChapter3Unlocked(storyManager);
    ensureChapter4Unlocked(storyManager);
    ensureChapter5Unlocked(storyManager);
  }, []);

  // Subscribe to StoryManager updates so Journal always reflects live progress
  useEffect(() => {
    syncUnlocks();
    const unsub = storyManager.subscribe(() => {
      setVersionTick((t) => t + 1);
    });
    return unsub;
  }, [syncUnlocks]);

  const openJournal = useCallback(() => {
    if (storyManager.activePhoneSession) return;
    syncUnlocks();
    audioSystem.playDialogueOpen();
    setConfirmReset(false);
    setStatusToast('');
    setBackupToast('');
    setBackupError('');
    setPendingImport(null);
    setScrapbookToast('');
    setReplayState(null);
    setScrapbookPhotos(scrapbookStorage.loadAll());
    setIsOpen(true);
    storyManager.setJournalOpen(true);
  }, [syncUnlocks]);

  const closeJournal = useCallback(() => {
    audioSystem.playDialogueClose();
    setConfirmReset(false);
    setStatusToast('');
    setBackupToast('');
    setBackupError('');
    setPendingImport(null);
    setScrapbookToast('');
    setReplayState(null);
    setIsOpen(false);
    storyManager.setJournalOpen(false);
  }, []);

  const toggleJournal = useCallback(() => {
    if (storyManager.activePhoneSession) return;
    if (isOpen) {
      closeJournal();
    } else {
      openJournal();
    }
  }, [isOpen, openJournal, closeJournal]);

  // Global J / Escape keyboard shortcut (disabled while PhoneMessengerModal or text input is focused)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.repeat) return;
      if (storyManager.activePhoneSession) return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      const key = e.key.toLowerCase();
      if (key === 'j') {
        e.preventDefault();
        toggleJournal();
      } else if (key === 'escape' && isOpen) {
        e.preventDefault();
        if (replayState) {
          audioSystem.playDialogueBlip();
          setReplayState(null);
        } else {
          closeJournal();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, replayState, toggleJournal, closeJournal]);

  const handleSaveProgress = () => {
    const ok = storyManager.save();
    audioSystem.playDialogueBlip();
    setStatusToast(ok ? 'Progress saved to local storage.' : 'Storage unavailable — progress kept in session.');
  };

  const handleExportBackup = () => {
    setBackupError('');
    setPendingImport(null);
    const { payload, json, filename } = createBackupPayload(storyManager, scrapbookStorage);
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      audioSystem.playDialogueBlip();
      const memCount = Object.keys(payload.story?.memories || {}).length;
      const photoCount = Object.keys(payload.scrapbook || {}).length;
      setBackupToast(
        `Backup exported (${filename}) — Ch. ${payload.story?.chapter?.number || 1}, ${memCount} memories, ${photoCount} photos.`
      );
    } catch {
      setBackupError('Could not trigger backup file download in this browser.');
    }
  };

  const handleSelectBackupFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setBackupToast('');
    setBackupError('');
    setPendingImport(null);
    if (!file) return;

    const reader = new FileReader();
    reader.onerror = () => {
      setBackupError('Could not read the selected backup file.');
    };
    reader.onload = () => {
      const result = validateBackupInput(String(reader.result || ''));
      if (!result.ok) {
        audioSystem.playDialogueClose();
        setBackupError(result.error);
        return;
      }
      audioSystem.playDialogueBlip();
      setConfirmReset(false);
      setPendingImport(result);
    };
    reader.readAsText(file);
  };

  const handleConfirmImportBackup = () => {
    if (!pendingImport || !pendingImport.ok) return;
    const res = applyBackupRestore(pendingImport, storyManager, scrapbookStorage);
    if (!res.ok) {
      setBackupError(res.error || 'Failed to restore backup.');
      return;
    }

    syncUnlocks();
    setScrapbookPhotos(scrapbookStorage.loadAll());
    setPendingImport(null);
    setBackupError('');
    audioSystem.playDoorTransition();

    if (res.scrapbookWarning) {
      setBackupToast(res.scrapbookWarning);
    } else {
      setBackupToast('Backup restored successfully!');
    }

    // Reload live Phaser campus scene with restored state cleanly
    setIsOpen(false);
    storyManager.setJournalOpen(false);
    if (typeof onRestoreBackup === 'function') {
      onRestoreBackup();
    }
  };

  const handleConfirmReset = () => {
    storyManager.closePhoneSession();
    storyManager.reset();
    ensureChapter1Initialized(storyManager);
    audioSystem.playDoorTransition();
    setConfirmReset(false);
    setStatusToast('');
    setReplayState(null);
    setIsOpen(false);
    storyManager.setJournalOpen(false);
    if (typeof onResetWorld === 'function') {
      onResetWorld();
    }
  };

  const handleAttachPhoto = async (slotId, event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const dataUrl = await compressUserPhotoFile(file);
      const res = scrapbookStorage.saveSlot(slotId, { dataUrl, caption: '' });
      if (res.ok) {
        audioSystem.playDialogueBlip();
        setScrapbookPhotos(res.data);
        setScrapbookToast('Personal photo attached locally to your Scrapbook.');
      } else {
        setScrapbookToast(
          res.reason === 'quota_exceeded'
            ? 'Browser storage full — try a smaller photo or remove an older slot.'
            : 'Could not attach that file. Please choose a standard image.'
        );
      }
    } catch {
      setScrapbookToast('Could not read image file.');
    }
  };

  const handleRemovePhoto = (slotId) => {
    audioSystem.playDialogueBlip();
    const updated = scrapbookStorage.removeSlot(slotId);
    setScrapbookPhotos(updated);
    setScrapbookToast('Photo removed from slot.');
  };

  const handleCaptionChange = (slotId, value) => {
    scrapbookStorage.updateCaption(slotId, value);
    setScrapbookPhotos((prev) => ({
      ...prev,
      [slotId]: prev[slotId] ? { ...prev[slotId], caption: value } : prev[slotId],
    }));
  };

  const handleStartMemoryReplay = (memDef) => {
    if (!storyManager.hasMemory(memDef.id)) return;
    audioSystem.playDialogueBlip();

    if (memDef.replayType === 'phone' || memDef.replayType === 'phone_june5') {
      const eventId = memDef.replayType === 'phone_june5' ? 'june5_proposal' : 'midnight_proposal';
      setReplayState(null);
      setIsOpen(false);
      storyManager.setJournalOpen(false);
      storyManager.openPhoneSession(eventId, { replay: true });
      return;
    }

    const pages = buildReadOnlyReplayPages(memDef.id);
    if (pages.length === 0) return;
    setReplayState({
      memory: memDef,
      queue: pages,
      index: 0,
    });
  };

  const handleReplayNext = () => {
    if (!replayState) return;
    audioSystem.playDialogueBlip();
    const nextIdx = replayState.index + 1;
    if (nextIdx >= replayState.queue.length) {
      setReplayState(null);
    } else {
      setReplayState({ ...replayState, index: nextIdx });
    }
  };

  const handleReplayChoice = (choice) => {
    if (!replayState) return;
    audioSystem.playDialogueBlip();
    const { queue, nextIndex } = applyReadOnlyReplayChoice(
      replayState.queue,
      replayState.index,
      choice
    );
    if (nextIndex >= queue.length) {
      setReplayState(null);
    } else {
      setReplayState({ ...replayState, queue, index: nextIndex });
    }
  };

  const isPhoneOpen = Boolean(storyManager.activePhoneSession);
  const chapter = storyManager.getChapter();
  const timePeriod = storyManager.getTimePeriod();
  const activeQuests = storyManager.getActiveQuests();
  const completedQuests = storyManager.getCompletedQuests();
  const unlockedMemories = storyManager.getMemories();
  const anyaLocation = storyManager.isWalkTogetherActive()
    ? 'Walking with Rocky'
    : npcScheduleSystem.getLocationLabel('anya', storyManager);
  const outfitLabel = storyManager.getOutfit() === 'formal' ? 'Formal Shirt' : 'Casual T-Shirt';

  const renderMemoryCard = (memDef, displayNumber) => {
    const unlocked = storyManager.hasMemory(memDef.id);
    return (
      <article
        key={memDef.id}
        className={`journal-card ${unlocked ? 'is-memory-unlocked' : 'is-memory-locked'}`}
      >
        <div className="journal-card-head">
          <span className="journal-card-title">
            {unlocked ? memDef.title : `Memory ${displayNumber}: ???`}
          </span>
          <span className={`journal-badge ${unlocked ? (memDef.isDated === false ? 'is-undated' : 'is-memory') : 'is-locked'}`}>
            {unlocked ? (memDef.dateLabel || 'UNLOCKED') : 'LOCKED'}
          </span>
        </div>
        <p className="journal-card-text">
          {unlocked ? memDef.summary : memDef.lockHint}
        </p>
        {unlocked && (
          <div className="journal-memory-footer">
            <button
              type="button"
              className="journal-btn is-replay"
              onClick={() => handleStartMemoryReplay(memDef)}
            >
              REPLAY MEMORY
            </button>
          </div>
        )}
      </article>
    );
  };

  const currentReplayPage = replayState ? replayState.queue[replayState.index] : null;
  const isLastReplayPage = replayState
    ? replayState.index >= replayState.queue.length - 1
    : false;

  return (
    <>
      {/* Accessible floating Journal button for touch & mouse players */}
      {!isOpen && !isPhoneOpen && (
        <button
          type="button"
          className="journal-trigger-btn"
          onClick={openJournal}
          aria-label="Open Journal (J)"
          title="Open Journal (J)"
        >
          JOURNAL [J]
        </button>
      )}

      {/* Pixel-Art Journal Modal Overlay */}
      {isOpen && (
        <div
          className="journal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Our Little World Journal"
          onWheel={(e) => e.stopPropagation()}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeJournal();
          }}
        >
          <div className="journal-panel">
            {/* Header */}
            <header className="journal-header">
              <div className="journal-header-left">
                <div className="journal-kicker">
                  CHAPTER {chapter.number} &bull; {formatTimePeriod(timePeriod).toUpperCase()}
                </div>
                <h2 className="journal-title">{chapter.title}</h2>
              </div>
              <button
                type="button"
                className="journal-close-btn"
                onClick={closeJournal}
                aria-label="Close Journal"
              >
                CLOSE [J]
              </button>
            </header>

            <p className="journal-chapter-desc">{chapter.description}</p>

            {/* Quick Status Bar */}
            <div className="journal-status-strip">
              <span>Rocky: {outfitLabel}</span>
              <span>
                Memories: {unlockedMemories.length} / {ALL_STORY_MEMORIES.length}
              </span>
              <span>Anya: {anyaLocation}</span>
              {storyManager.isWalkTogetherUnlocked() && (
                <button
                  type="button"
                  className={`journal-walk-pill ${storyManager.isWalkTogetherActive() ? 'is-on' : ''}`}
                  onClick={() => {
                    audioSystem.playDialogueBlip();
                    storyManager.toggleWalkTogether();
                  }}
                >
                  {storyManager.isWalkTogetherActive() ? 'Walk Together: ON' : 'Walk Together: OFF'}
                </button>
              )}
            </div>

            {/* Navigation Tabs */}
            <nav className="journal-tabs" aria-label="Journal Sections">
              <button
                type="button"
                className={`journal-tab ${activeTab === 'quests' ? 'is-active' : ''}`}
                onClick={() => {
                  audioSystem.playDialogueBlip();
                  setActiveTab('quests');
                  setConfirmReset(false);
                  setReplayState(null);
                }}
              >
                QUESTS ({activeQuests.length})
              </button>
              <button
                type="button"
                className={`journal-tab ${activeTab === 'memories' ? 'is-active' : ''}`}
                onClick={() => {
                  audioSystem.playDialogueBlip();
                  setActiveTab('memories');
                  setConfirmReset(false);
                }}
              >
                MEMORIES ({unlockedMemories.length}/{ALL_STORY_MEMORIES.length})
              </button>
              <button
                type="button"
                className={`journal-tab ${activeTab === 'scrapbook' ? 'is-active' : ''}`}
                onClick={() => {
                  audioSystem.playDialogueBlip();
                  setActiveTab('scrapbook');
                  setConfirmReset(false);
                  setReplayState(null);
                }}
              >
                SCRAPBOOK
              </button>
              <button
                type="button"
                className={`journal-tab ${activeTab === 'system' ? 'is-active' : ''}`}
                onClick={() => {
                  audioSystem.playDialogueBlip();
                  setActiveTab('system');
                  setConfirmReset(false);
                  setReplayState(null);
                }}
              >
                SAVE &amp; DATA
              </button>
            </nav>

            {/* Scrollable Tab Content */}
            <section className="journal-body">
              {activeTab === 'quests' && (
                <div className="journal-section">
                  <h3 className="journal-section-title">ACTIVE QUESTS</h3>
                  {activeQuests.length === 0 ? (
                    <div className="journal-empty-card">
                      {storyManager.hasFlag('chapter_5_completed')
                        ? 'All available Chapters 1–5 quests are complete. Walk around BPUT Campus with Anya, revisit Plutone Mall, Hanuman Vatika, check the Scrapbook Timeline, or replay any Memory!'
                        : storyManager.hasFlag('chapter_4_completed')
                          ? 'Chapter 4 is complete. Head to BPUT Main Gate or talk to Anya to visit Plutone Mall together!'
                          : storyManager.hasFlag('chapter_3_completed')
                            ? 'Chapter 3 is complete (June 5, 2023). Head to BPUT Main Gate or talk to Anya to visit Hanuman Vatika!'
                            : 'All current quests are complete. Explore BPUT Campus or check your collected Memories!'}
                    </div>
                  ) : (
                    activeQuests.map((q) => (
                      <article key={q.id} className="journal-card is-active-quest">
                        <div className="journal-card-head">
                          <span className="journal-card-title">{q.title}</span>
                          <span className="journal-badge is-active">ACTIVE</span>
                        </div>
                        <p className="journal-card-text">{q.description}</p>
                        <div className="journal-current-step">Next: {q.step}</div>
                        {Array.isArray(q.objectives) && q.objectives.length > 0 && (
                          <ul className="journal-objectives">
                            {q.objectives.map((obj, idx) => (
                              <li key={idx} className={obj.done ? 'is-done' : ''}>
                                <span className="journal-check">{obj.done ? '[x]' : '[ ]'}</span>
                                <span>{obj.text}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </article>
                    ))
                  )}

                  <h3 className="journal-section-title">COMPLETED QUESTS</h3>
                  {completedQuests.length === 0 ? (
                    <div className="journal-empty-card">No quests completed yet.</div>
                  ) : (
                    completedQuests.map((q) => (
                      <article key={q.id} className="journal-card is-completed-quest">
                        <div className="journal-card-head">
                          <span className="journal-card-title">{q.title}</span>
                          <span className="journal-badge is-done">DONE</span>
                        </div>
                        <p className="journal-card-text">{q.description}</p>
                      </article>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'memories' && !replayState && (
                <div className="journal-section">
                  <h3 className="journal-section-title">CHAPTER 1 — FIRST ENCOUNTERS</h3>
                  {CHAPTER_1_MEMORY_ITEMS.map((memDef, idx) =>
                    renderMemoryCard(memDef, idx + 1)
                  )}

                  <h3 className="journal-section-title">CHAPTER 2 — THE MIDNIGHT PROPOSAL</h3>
                  {CHAPTER_2_MEMORY_ITEMS.map((memDef, idx) =>
                    renderMemoryCard(memDef, CHAPTER_1_MEMORY_ITEMS.length + idx + 1)
                  )}

                  <h3 className="journal-section-title">CHAPTER 3 — JUNE 5, 2023</h3>
                  {CHAPTER_3_MEMORY_ITEMS.map((memDef, idx) =>
                    renderMemoryCard(
                      memDef,
                      CHAPTER_1_MEMORY_ITEMS.length + CHAPTER_2_MEMORY_ITEMS.length + idx + 1
                    )
                  )}

                  <h3 className="journal-section-title">CHAPTER 4 — HANUMAN VATIKA</h3>
                  {CHAPTER_4_MEMORY_ITEMS.map((memDef, idx) =>
                    renderMemoryCard(
                      memDef,
                      CHAPTER_1_MEMORY_ITEMS.length +
                        CHAPTER_2_MEMORY_ITEMS.length +
                        CHAPTER_3_MEMORY_ITEMS.length +
                        idx +
                        1
                    )
                  )}

                  <h3 className="journal-section-title">CHAPTER 5 — PLUTONE MALL</h3>
                  {CHAPTER_5_MEMORY_ITEMS.map((memDef, idx) =>
                    renderMemoryCard(
                      memDef,
                      CHAPTER_1_MEMORY_ITEMS.length +
                        CHAPTER_2_MEMORY_ITEMS.length +
                        CHAPTER_3_MEMORY_ITEMS.length +
                        CHAPTER_4_MEMORY_ITEMS.length +
                        idx +
                        1
                    )
                  )}
                </div>
              )}

              {/* Inline Read-Only Replay Reader for Dialogue Memories (Chapters 1 & 4) */}
              {activeTab === 'memories' && replayState && currentReplayPage && (
                <div className="journal-section">
                  <div className="journal-replay-banner" role="note">
                    REPLAY MODE &mdash; Progress Unchanged
                  </div>

                  <div className="journal-card is-replay-reader">
                    <div className="journal-card-head">
                      <span className="journal-card-title">{replayState.memory.title}</span>
                      <span className="journal-badge is-memory">
                        {replayState.index + 1} / {replayState.queue.length}
                      </span>
                    </div>

                    {currentReplayPage.speaker && (
                      <div className="journal-replay-speaker">{currentReplayPage.speaker}</div>
                    )}

                    <p className="journal-replay-text">{currentReplayPage.text}</p>

                    {currentReplayPage.choices && currentReplayPage.choices.length > 0 ? (
                      <div className="journal-replay-choices">
                        {currentReplayPage.choices.map((choice, idx) => (
                          <button
                            key={idx}
                            type="button"
                            className="journal-replay-choice-btn"
                            onClick={() => handleReplayChoice(choice)}
                          >
                            &gt; {choice.label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="journal-actions">
                        <button
                          type="button"
                          className="journal-btn is-primary"
                          onClick={handleReplayNext}
                        >
                          {isLastReplayPage ? 'FINISH REPLAY' : 'NEXT'}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="journal-actions">
                    <button
                      type="button"
                      className="journal-btn"
                      onClick={() => {
                        audioSystem.playDialogueBlip();
                        setReplayState(null);
                      }}
                    >
                      BACK TO MEMORIES
                    </button>
                  </div>
                </div>
              )}

              {/* Relationship Timeline & Optional Personal Photo Scrapbook */}
              {activeTab === 'scrapbook' && (
                <div className="journal-section">
                  <h3 className="journal-section-title">RELATIONSHIP TIMELINE</h3>
                  <div className="timeline-legend">
                    <span className="journal-badge is-memory">CONFIRMED DATE</span>
                    <span className="journal-badge is-undated">UNDATED MEMORY</span>
                  </div>

                  <div className="scrapbook-timeline">
                    {RELATIONSHIP_TIMELINE_ENTRIES.map((item) => {
                      const unlocked = storyManager.hasMemory(item.memoryId);
                      return (
                        <article
                          key={item.id}
                          className={`timeline-item ${unlocked ? 'is-unlocked' : 'is-locked'} ${
                            item.confirmedDate ? 'is-dated' : 'is-undated-item'
                          }`}
                        >
                          <div className="timeline-dot" aria-hidden="true" />
                          <div className="timeline-content">
                            <div className="journal-card-head">
                              <span className="journal-card-title">
                                {unlocked ? item.title : 'Undiscovered Milestone'}
                              </span>
                              <span
                                className={`journal-badge ${
                                  !unlocked
                                    ? 'is-locked'
                                    : item.confirmedDate
                                      ? 'is-memory'
                                      : 'is-undated'
                                }`}
                              >
                                {unlocked
                                  ? item.confirmedDate
                                    ? item.dateDisplay
                                    : 'UNDATED • Date not specified'
                                  : 'LOCKED'}
                              </span>
                            </div>
                            <p className="journal-card-text">
                              {unlocked
                                ? item.note
                                : 'Continue exploring chapters to unlock this milestone on your timeline.'}
                            </p>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <h3 className="journal-section-title">PERSONAL PHOTO SCRAPBOOK (OPTIONAL)</h3>
                  <p className="journal-card-text">
                    Attach your own real couple photographs directly from your device whenever you like. Photos stay private in your browser&apos;s local storage — no placeholder or synthetic portraits are generated.
                  </p>

                  {scrapbookToast && (
                    <div className="journal-toast" role="status">
                      {scrapbookToast}
                    </div>
                  )}

                  <div className="scrapbook-gallery">
                    {SCRAPBOOK_PHOTO_SLOTS.map((slot) => {
                      const attached = scrapbookPhotos[slot.id];
                      return (
                        <div key={slot.id} className="scrapbook-photo-card">
                          <div className="scrapbook-photo-title">{slot.title}</div>
                          {attached?.dataUrl ? (
                            <>
                              <div className="scrapbook-photo-frame">
                                <img
                                  src={attached.dataUrl}
                                  alt={attached.caption || slot.title}
                                  className="scrapbook-photo-img"
                                />
                              </div>
                              <input
                                type="text"
                                className="scrapbook-caption-input"
                                value={attached.caption || ''}
                                onChange={(e) => handleCaptionChange(slot.id, e.target.value)}
                                placeholder="Add a short memory caption..."
                                maxLength={120}
                                aria-label={`Caption for ${slot.title}`}
                              />
                              <div className="scrapbook-photo-actions">
                                <label className="journal-btn is-replay scrapbook-upload-label">
                                  REPLACE
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="scrapbook-file-input"
                                    onChange={(e) => handleAttachPhoto(slot.id, e)}
                                  />
                                </label>
                                <button
                                  type="button"
                                  className="journal-btn is-danger scrapbook-remove-btn"
                                  onClick={() => handleRemovePhoto(slot.id)}
                                >
                                  REMOVE
                                </button>
                              </div>
                            </>
                          ) : (
                            <div className="scrapbook-empty-frame">
                              <span className="scrapbook-empty-icon">[ PHOTO SLOT ]</span>
                              <p className="scrapbook-empty-hint">{slot.placeholderHint}</p>
                              <label className="journal-btn is-primary scrapbook-upload-label">
                                ATTACH PHOTO
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="scrapbook-file-input"
                                  onChange={(e) => handleAttachPhoto(slot.id, e)}
                                />
                              </label>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'system' && (
                <div className="journal-section">
                  <h3 className="journal-section-title">SAVE &amp; PROGRESS MANAGEMENT</h3>

                  <div className="journal-card">
                    <div className="journal-card-head">
                      <span className="journal-card-title">Local Save File</span>
                      <span className="journal-badge is-memory">
                        {formatSavedTime(storyManager.getSavedAt())}
                      </span>
                    </div>
                    <p className="journal-card-text">
                      Progress auto-saves whenever chapters, time of day, quests, memories, flags, or Rocky&apos;s outfit change. You can also save manually below.
                    </p>

                    <div className="journal-actions">
                      <button
                        type="button"
                        className="journal-btn is-primary"
                        onClick={handleSaveProgress}
                      >
                        SAVE PROGRESS
                      </button>

                      {!confirmReset && (
                        <button
                          type="button"
                          className="journal-btn is-danger"
                          onClick={() => {
                            audioSystem.playDialogueBlip();
                            setConfirmReset(true);
                          }}
                        >
                          RESET PROGRESS
                        </button>
                      )}
                    </div>

                    {statusToast && (
                      <div className="journal-toast" role="status">
                        {statusToast}
                      </div>
                    )}

                    {confirmReset && (
                      <div className="journal-confirm-box">
                        <p className="journal-confirm-text">
                          Reset all story progress across Chapters 1–4, quests, collected memories, time of day, and outfit back to the beginning? This cannot be undone.
                        </p>
                        <div className="journal-actions">
                          <button
                            type="button"
                            className="journal-btn is-danger"
                            onClick={handleConfirmReset}
                          >
                            CONFIRM RESET
                          </button>
                          <button
                            type="button"
                            className="journal-btn"
                            onClick={() => setConfirmReset(false)}
                          >
                            CANCEL
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Export & Import Backup Card */}
                  <div className="journal-card">
                    <div className="journal-card-head">
                      <span className="journal-card-title">Backup &amp; Restore (.JSON)</span>
                      <span className="journal-badge is-memory">CROSS-DEVICE</span>
                    </div>
                    <p className="journal-card-text">
                      Export all story progress, chapters, quests, memories, flags, outfits, and personal scrapbook photos into one JSON file — or restore a previous backup after previewing it.
                    </p>

                    <div className="journal-actions">
                      <button
                        type="button"
                        className="journal-btn is-primary"
                        onClick={handleExportBackup}
                      >
                        EXPORT BACKUP
                      </button>

                      <label className="journal-btn is-replay scrapbook-upload-label">
                        IMPORT BACKUP
                        <input
                          type="file"
                          accept="application/json,.json"
                          className="scrapbook-file-input"
                          onChange={handleSelectBackupFile}
                        />
                      </label>
                    </div>

                    {backupToast && (
                      <div className="journal-toast" role="status">
                        {backupToast}
                      </div>
                    )}

                    {backupError && (
                      <div className="journal-error-box" role="alert">
                        Import failed: {backupError}
                      </div>
                    )}

                    {pendingImport?.ok && pendingImport.preview && (
                      <div className="backup-preview-box">
                        <div className="backup-preview-title">BACKUP PREVIEW — CONFIRM RESTORE</div>
                        <ul className="backup-preview-list">
                          <li>
                            Chapter: Chapter {pendingImport.preview.chapterNumber} &mdash;{' '}
                            {pendingImport.preview.chapterTitle}
                          </li>
                          <li>
                            Time &amp; Outfit: {formatTimePeriod(pendingImport.preview.timePeriod)} &bull;{' '}
                            {pendingImport.preview.outfit === 'formal' ? 'Formal Shirt' : 'Casual T-Shirt'}
                          </li>
                          <li>
                            Memories: {pendingImport.preview.memoriesCount} / {ALL_STORY_MEMORIES.length}
                          </li>
                          <li>
                            Quests: {pendingImport.preview.completedQuestsCount} completed,{' '}
                            {pendingImport.preview.activeQuestsCount} active
                          </li>
                          <li>
                            Personal Scrapbook Photos: {pendingImport.preview.photoCount}
                          </li>
                          {pendingImport.preview.exportedAt && (
                            <li>
                              Exported: {new Date(pendingImport.preview.exportedAt).toLocaleString()}
                            </li>
                          )}
                        </ul>
                        <p className="backup-preview-warning">
                          Restoring this backup will overwrite your current local save and scrapbook photos.
                        </p>
                        <div className="journal-actions">
                          <button
                            type="button"
                            className="journal-btn is-primary"
                            onClick={handleConfirmImportBackup}
                          >
                            CONFIRM RESTORE
                          </button>
                          <button
                            type="button"
                            className="journal-btn"
                            onClick={() => {
                              audioSystem.playDialogueClose();
                              setPendingImport(null);
                            }}
                          >
                            CANCEL
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </>
  );
}
