import React, { useEffect, useState, useRef, useCallback } from 'react';
import storyManager from '../game/systems/StoryManager.js';
import audioSystem from '../game/systems/AudioSystem.js';
import {
  MIDNIGHT_PROPOSAL_STAGES,
  completeChapter2MidnightProposal,
} from '../data/storyChapter2.js';
import {
  JUNE5_PROPOSAL_STAGES,
  completeChapter3June5Proposal,
} from '../data/storyChapter3.js';

const PHONE_EVENT_CONFIGS = {
  midnight_proposal: {
    ariaLabel: 'NightLine — December 11, 2022 Midnight Message',
    dateBadge: 'DEC 11, 2022',
    feedDatePill: 'December 11, 2022 • 12:00 AM',
    statusIdle: 'Online • Late Night',
    completeButtonLabel: 'RECORD MEMORY 4 & CLOSE PHONE [ENTER]',
    themeClass: 'is-midnight',
    stages: MIDNIGHT_PROPOSAL_STAGES,
    onComplete: completeChapter2MidnightProposal,
  },
  june5_proposal: {
    ariaLabel: 'NightLine — June 5, 2023 Message from Anya',
    dateBadge: 'JUNE 5, 2023',
    feedDatePill: 'June 5, 2023',
    statusIdle: 'Online • BPUT Campus',
    completeButtonLabel: 'RECORD MEMORY 5 & CLOSE PHONE [ENTER]',
    themeClass: 'is-june5',
    stages: JUNE5_PROPOSAL_STAGES,
    onComplete: completeChapter3June5Proposal,
  },
};

/**
 * PhoneMessengerModal renders the original pixel-art messaging UI ("NightLine")
 * for Chapter 2 (December 11, 2022) and Chapter 3 (June 5, 2023).
 * Supports both live story progression and side-effect-free Memory Replay mode.
 */
export default function PhoneMessengerModal() {
  const [session, setSession] = useState(() => storyManager.activePhoneSession);
  const [stageIndex, setStageIndex] = useState(0);
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [chosenFlags, setChosenFlags] = useState({});
  const [fontScale, setFontScale] = useState(1);
  const [isClosing, setIsClosing] = useState(false);
  const backdropRef = useRef(null);
  const deviceRef = useRef(null);
  const chatScrollRef = useRef(null);
  const typingTimerRef = useRef(null);
  const closeTimerRef = useRef(null);
  const pinchRef = useRef({ distance: null, startScale: 1 });
  const fontScaleRef = useRef(fontScale);

  useEffect(() => {
    fontScaleRef.current = fontScale;
  }, [fontScale]);

  const clearTypingTimer = useCallback(() => {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
  }, []);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  // Initialize / reset local phone state whenever a new phone session opens
  useEffect(() => {
    const unsub = storyManager.subscribe((type) => {
      if (type === 'phone' || type === 'reset') {
        clearTypingTimer();
        clearCloseTimer();
        const nextSession = storyManager.activePhoneSession;
        const cfg = nextSession ? PHONE_EVENT_CONFIGS[nextSession.eventId] : null;
        setSession(cfg ? { ...nextSession } : null);
        setIsClosing(false);
        setFontScale(1);
        pinchRef.current = { distance: null, startScale: 1 };
        if (cfg) {
          const firstStage = cfg.stages[0];
          setStageIndex(0);
          setMessages(firstStage?.messages ? [...firstStage.messages] : []);
          setIsTyping(false);
          setChosenFlags({});
          audioSystem.playPhoneNotification();
        }
      }
    });
    return () => {
      clearTypingTimer();
      clearCloseTimer();
      unsub();
    };
  }, [clearTypingTimer, clearCloseTimer]);

  // Isolate gestures & wheel events non-passively:
  // - Prevent browser page zoom from trackpad pinch or Ctrl+wheel
  // - Prevent mobile browser page zoom from 2-finger touch pinch
  // - Scale ONLY the chat text within the modal via CSS custom property
  // - Prevent touch & wheel propagation to Phaser canvas below
  useEffect(() => {
    const backdrop = backdropRef.current;
    if (!backdrop) return undefined;

    const onWheel = (e) => {
      e.stopPropagation();
      if (e.ctrlKey) {
        // Trackpad pinch gesture or Ctrl+MouseWheel on desktop
        e.preventDefault();
        const delta = -e.deltaY;
        const step = delta > 0 ? 0.05 : -0.05;
        setFontScale((prev) =>
          Math.min(1.5, Math.max(1.0, Math.round((prev + step) * 20) / 20))
        );
      }
    };

    const onTouchStart = (e) => {
      e.stopPropagation();
      if (e.touches && e.touches.length === 2) {
        e.preventDefault();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        pinchRef.current = {
          distance: Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY),
          startScale: fontScaleRef.current,
        };
      }
    };

    const onTouchMove = (e) => {
      if (e.touches && e.touches.length === 2 && pinchRef.current.distance) {
        e.preventDefault();
        e.stopPropagation();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const currentDist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
        if (pinchRef.current.distance > 5) {
          const ratio = currentDist / pinchRef.current.distance;
          const next = Math.min(
            1.5,
            Math.max(1.0, Math.round(pinchRef.current.startScale * ratio * 20) / 20)
          );
          setFontScale(next);
        }
      }
    };

    const onTouchEnd = (e) => {
      e.stopPropagation();
      if (!e.touches || e.touches.length < 2) {
        pinchRef.current.distance = null;
      }
    };

    const onGesture = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };

    backdrop.addEventListener('wheel', onWheel, { passive: false });
    backdrop.addEventListener('touchstart', onTouchStart, { passive: false });
    backdrop.addEventListener('touchmove', onTouchMove, { passive: false });
    backdrop.addEventListener('touchend', onTouchEnd, { passive: false });
    backdrop.addEventListener('touchcancel', onTouchEnd, { passive: false });
    backdrop.addEventListener('gesturestart', onGesture, { passive: false });
    backdrop.addEventListener('gesturechange', onGesture, { passive: false });
    backdrop.addEventListener('gestureend', onGesture, { passive: false });

    return () => {
      backdrop.removeEventListener('wheel', onWheel);
      backdrop.removeEventListener('touchstart', onTouchStart);
      backdrop.removeEventListener('touchmove', onTouchMove);
      backdrop.removeEventListener('touchend', onTouchEnd);
      backdrop.removeEventListener('touchcancel', onTouchEnd);
      backdrop.removeEventListener('gesturestart', onGesture);
      backdrop.removeEventListener('gesturechange', onGesture);
      backdrop.removeEventListener('gestureend', onGesture);
    };
  }, [session]);

  // Auto-scroll message feed as new bubbles appear
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isTyping, stageIndex]);

  const activeConfig = session ? PHONE_EVENT_CONFIGS[session.eventId] : null;
  const stages = activeConfig ? activeConfig.stages : [];

  // Smooth phone zoom-out exit on close button or ESC
  const handleClose = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    clearTypingTimer();
    audioSystem.playDialogueClose();

    closeTimerRef.current = setTimeout(() => {
      setFontScale(1);
      setIsClosing(false);
      storyManager.closePhoneSession();
    }, 200);
  }, [isClosing, clearTypingTimer]);

  // Smooth phone zoom-out exit on completing reflection
  const handleCompleteReflection = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    clearTypingTimer();
    audioSystem.playDialogueClose();

    if (session && activeConfig && !session.replay) {
      Object.entries(chosenFlags).forEach(([k, v]) => {
        storyManager.setFlag(k, v);
      });
      activeConfig.onComplete(storyManager);
    }

    closeTimerRef.current = setTimeout(() => {
      setFontScale(1);
      setIsClosing(false);
      storyManager.closePhoneSession();
    }, 200);
  }, [isClosing, clearTypingTimer, session, activeConfig, chosenFlags]);

  const handleSelectChoice = useCallback(
    (choice) => {
      if (isTyping || !choice || !activeConfig) return;
      audioSystem.playDialogueBlip();

      if (choice.flagKey) {
        setChosenFlags((prev) => ({ ...prev, [choice.flagKey]: choice.flagValue }));
      }

      if (choice.followUpMessage) {
        setMessages((prev) => [...prev, choice.followUpMessage]);
      }

      const nextIdx = stageIndex + 1;
      const nextStage = activeConfig.stages[nextIdx];
      if (!nextStage) return;

      if (nextStage.isReflection) {
        setIsTyping(true);
        typingTimerRef.current = setTimeout(() => {
          setIsTyping(false);
          setStageIndex(nextIdx);
          audioSystem.playDialogueBlip();
        }, 420);
      } else {
        setIsTyping(true);
        typingTimerRef.current = setTimeout(() => {
          setIsTyping(false);
          setStageIndex(nextIdx);
          if (Array.isArray(nextStage.messages) && nextStage.messages.length > 0) {
            setMessages((prev) => [...prev, ...nextStage.messages]);
          }
          audioSystem.playPhoneNotification();
        }, 520);
      }
    },
    [isTyping, stageIndex, activeConfig]
  );

  // Keyboard shortcuts while PhoneMessengerModal is active (1/2 for choices, Enter on reflection, Esc to close)
  useEffect(() => {
    if (!session || !activeConfig) return undefined;

    const onKeyDown = (e) => {
      if (e.repeat) return;
      const stage = activeConfig.stages[stageIndex];
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      } else if (!isTyping && stage && !stage.isReflection && Array.isArray(stage.choices)) {
        if (e.key === '1' && stage.choices[0]) {
          e.preventDefault();
          handleSelectChoice(stage.choices[0]);
        } else if (e.key === '2' && stage.choices[1]) {
          e.preventDefault();
          handleSelectChoice(stage.choices[1]);
        }
      } else if (!isTyping && stage?.isReflection && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleCompleteReflection();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session, activeConfig, stageIndex, isTyping, handleClose, handleSelectChoice, handleCompleteReflection]);

  if (!session || !activeConfig) {
    return null;
  }

  const currentStage = stages[stageIndex] || stages[0];
  const isReplay = Boolean(session.replay);

  return (
    <div
      ref={backdropRef}
      className={`phone-backdrop ${isClosing ? 'is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={activeConfig.ariaLabel}
    >
      <div
        ref={deviceRef}
        className={`phone-device ${activeConfig.themeClass} ${isClosing ? 'is-closing' : ''}`}
      >
        {/* Top Pixel Status Bar */}
        <div className="phone-status-bar">
          <span className="phone-brand">NIGHTLINE</span>
          <span className="phone-clock">{currentStage.timeLabel || activeConfig.dateBadge}</span>
          <span className="phone-signal">{activeConfig.dateBadge}</span>
        </div>

        {isReplay && (
          <div className="phone-replay-banner" role="note">
            REPLAY MODE &mdash; Progress Unchanged
          </div>
        )}

        {/* Contact Header */}
        <header className="phone-chat-header">
          <div className="phone-avatar" aria-hidden="true">
            A
          </div>
          <div className="phone-contact-info">
            <div className="phone-contact-name">Anya</div>
            <div className="phone-contact-status">
              {isTyping ? 'typing...' : activeConfig.statusIdle}
            </div>
          </div>
          <div className="phone-header-actions">
            <button
              type="button"
              className="phone-zoom-btn"
              onClick={() =>
                setFontScale((s) => (s >= 1.4 ? 1 : Math.round((s + 0.15) * 100) / 100))
              }
              aria-label="Toggle chat text size"
              title={`Chat text size: ${fontScale}x (Click to cycle)`}
            >
              {fontScale > 1 ? `${fontScale}x` : 'Aa'}
            </button>
            <button
              type="button"
              className="phone-close-btn"
              onClick={handleClose}
              aria-label="Put phone down"
              title="Put phone down (Esc)"
            >
              [X]
            </button>
          </div>
        </header>

        {/* Subtle Narration Bar */}
        {!currentStage.isReflection && currentStage.narration && (
          <div className="phone-narration">{currentStage.narration}</div>
        )}

        {/* Message Feed */}
        <div
          className="phone-messages"
          ref={chatScrollRef}
          style={{ '--phone-chat-scale': fontScale }}
        >
          <div className="phone-date-pill">{activeConfig.feedDatePill}</div>

          {messages.map((msg, idx) => {
            const isRocky = msg.sender === 'rocky';
            const isNote = msg.kind === 'note';
            return (
              <div
                key={idx}
                className={`phone-bubble-row ${
                  isNote ? 'is-note' : isRocky ? 'is-rocky' : 'is-anya'
                }`}
              >
                <div className="phone-bubble">
                  <div className="phone-bubble-meta">
                    <span>{isRocky ? 'Rocky' : 'Anya'}</span>
                    <span>{msg.time}</span>
                  </div>
                  <p className="phone-bubble-text">{msg.text}</p>
                </div>
              </div>
            );
          })}

          {isTyping && (
            <div className="phone-bubble-row is-anya">
              <div className="phone-bubble is-typing-bubble">
                <span className="phone-typing-dots">Anya is typing . . .</span>
              </div>
            </div>
          )}

          {/* Reflective Closing Card */}
          {!isTyping && currentStage.isReflection && (
            <div className="phone-reflection-card">
              <div className="phone-reflection-title">{currentStage.reflectionTitle}</div>
              {currentStage.reflectionText.map((para, idx) => (
                <p key={idx} className="phone-reflection-text">
                  {para}
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Interactive Choice / Action Footer */}
        <footer className="phone-footer">
          {isTyping ? (
            <div className="phone-waiting-hint">Waiting for message...</div>
          ) : currentStage.isReflection ? (
            <button
              type="button"
              className="phone-action-btn is-complete"
              onClick={handleCompleteReflection}
            >
              {isReplay ? 'FINISH REPLAY [ENTER]' : activeConfig.completeButtonLabel}
            </button>
          ) : (
            <div className="phone-choices">
              {currentStage.prompt && (
                <div className="phone-choice-prompt">{currentStage.prompt}</div>
              )}
              {(currentStage.choices || []).map((choice, idx) => (
                <button
                  key={choice.id}
                  type="button"
                  className="phone-choice-btn"
                  onClick={() => handleSelectChoice(choice)}
                >
                  <span className="phone-choice-key">[{idx + 1}]</span>
                  <span>{choice.label}</span>
                </button>
              ))}
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
