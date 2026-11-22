import React, { useState, useEffect, useRef, useCallback } from 'react';
import storyManager from '../game/systems/StoryManager.js';
import audioSystem from '../game/systems/AudioSystem.js';
import {
  WARDROBE_TOPS,
  WARDROBE_BOTTOMS,
  WARDROBE_FOOTWEAR,
  WARDROBE_PRESETS,
  DEFAULT_OUTFIT,
  getTop,
  getBottom,
  getFootwear,
} from '../data/wardrobeData.js';
import { renderRockyPreviewCanvas } from '../game/assets/rockySpriteGenerator.js';
import '../styles/wardrobeModal.css';

export default function WardrobeModal() {
  const [isOpen, setIsOpen] = useState(() => storyManager.isWardrobeOpen || false);
  const [activeTab, setActiveTab] = useState('tops'); // 'tops' | 'bottoms' | 'footwear' | 'presets'
  const [direction, setDirection] = useState('down'); // 'down' | 'left' | 'right' | 'up'

  const [selectedTop, setSelectedTop] = useState(() => storyManager.getCustomOutfit().top);
  const [selectedBottom, setSelectedBottom] = useState(() => storyManager.getCustomOutfit().bottom);
  const [selectedFootwear, setSelectedFootwear] = useState(() => storyManager.getCustomOutfit().footwear);
  const [activePreset, setActivePreset] = useState(() => storyManager.getCustomOutfit().preset);

  const canvasRef = useRef(null);

  // Sync open state with StoryManager
  useEffect(() => {
    const unsub = storyManager.subscribe((type, detail) => {
      if (type === 'wardrobe') {
        const nextOpen = Boolean(detail?.isOpen);
        setIsOpen(nextOpen);
        if (nextOpen) {
          const current = storyManager.getCustomOutfit();
          setSelectedTop(current.top);
          setSelectedBottom(current.bottom);
          setSelectedFootwear(current.footwear);
          setActivePreset(current.preset);
          setDirection('down');
        }
      }
    });

    return () => unsub();
  }, []);

  // Update live canvas preview whenever selection or direction changes
  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    const outfit = {
      top: selectedTop,
      bottom: selectedBottom,
      footwear: selectedFootwear,
    };
    renderRockyPreviewCanvas(canvasRef.current, outfit, direction, 4);
  }, [isOpen, selectedTop, selectedBottom, selectedFootwear, direction]);

  const refocusGameCanvas = useCallback(() => {
    if (typeof document !== 'undefined') {
      try {
        const activeEl = document.activeElement;
        if (activeEl && typeof activeEl.blur === 'function') {
          activeEl.blur();
        }
        const canvas = document.querySelector('#game-container canvas');
        if (canvas && typeof canvas.focus === 'function') {
          canvas.focus();
        }
      } catch {}
    }
  }, []);

  const handleClose = useCallback(() => {
    try {
      audioSystem.playDialogueBlip();
    } catch {}
    storyManager.setWardrobeOpen(false);
    refocusGameCanvas();
  }, [refocusGameCanvas]);

  const handleApply = useCallback(() => {
    try {
      audioSystem.playDialogueOpen();
    } catch {}

    // 1. Close wardrobe modal immediately so locks release and pause clears
    storyManager.setWardrobeOpen(false);

    // 2. Persist custom outfit and update in-game sprite
    storyManager.setCustomOutfit({
      top: selectedTop,
      bottom: selectedBottom,
      footwear: selectedFootwear,
      preset: activePreset,
    });

    // 3. Return focus to game canvas for seamless keyboard/gamepad navigation
    refocusGameCanvas();
  }, [selectedTop, selectedBottom, selectedFootwear, activePreset, refocusGameCanvas]);

  // Handle keyboard shortcut: Escape to close
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        e.preventDefault();
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  // Ensure modal cleanup on component unmount
  useEffect(() => {
    return () => {
      if (storyManager.isWardrobeOpen) {
        storyManager.setWardrobeOpen(false);
      }
    };
  }, []);

  const handleSelectTop = (topId) => {
    try {
      audioSystem.playDialogueBlip();
    } catch {}
    setSelectedTop(topId);
    setActivePreset(null);
  };

  const handleSelectBottom = (bottomId) => {
    try {
      audioSystem.playDialogueBlip();
    } catch {}
    setSelectedBottom(bottomId);
    setActivePreset(null);
  };

  const handleSelectFootwear = (footwearId) => {
    try {
      audioSystem.playDialogueBlip();
    } catch {}
    setSelectedFootwear(footwearId);
    setActivePreset(null);
  };

  const handleSelectPreset = (preset) => {
    try {
      audioSystem.playDialogueBlip();
    } catch {}
    setSelectedTop(preset.top);
    setSelectedBottom(preset.bottom);
    setSelectedFootwear(preset.footwear);
    setActivePreset(preset.id);
  };

  const handleRotate = (dir) => {
    try {
      audioSystem.playDialogueBlip();
    } catch {}
    setDirection(dir);
  };

  if (!isOpen) return null;

  const currentTopDef = getTop(selectedTop);
  const currentBottomDef = getBottom(selectedBottom);
  const currentFootwearDef = getFootwear(selectedFootwear);

  return (
    <div className="wardrobe-backdrop" role="dialog" aria-modal="true" aria-label="Rocky's Wardrobe">
      <div className="wardrobe-dialog">
        {/* Header */}
        <div className="wardrobe-header">
          <div className="wardrobe-title-group">
            <span className="wardrobe-icon">🚪</span>
            <div>
              <h2 className="wardrobe-title">Rocky's Wardrobe (Almirah)</h2>
              <span className="wardrobe-subtitle">Himalaya Hall of Residence • Boys' Hostel</span>
            </div>
          </div>
          <button
            type="button"
            className="wardrobe-close-btn"
            onClick={handleClose}
            aria-label="Close Wardrobe (Esc)"
          >
            [X] Close
          </button>
        </div>

        {/* Categories Navigation */}
        <div className="wardrobe-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tops'}
            className={`wardrobe-tab-btn ${activeTab === 'tops' ? 'active' : ''}`}
            onClick={() => {
              audioSystem.playDialogueBlip();
              setActiveTab('tops');
            }}
          >
            <span>👕 Tops</span>
            <span className="wardrobe-tab-count">{WARDROBE_TOPS.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bottoms'}
            className={`wardrobe-tab-btn ${activeTab === 'bottoms' ? 'active' : ''}`}
            onClick={() => {
              audioSystem.playDialogueBlip();
              setActiveTab('bottoms');
            }}
          >
            <span>👖 Bottoms</span>
            <span className="wardrobe-tab-count">{WARDROBE_BOTTOMS.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'footwear'}
            className={`wardrobe-tab-btn ${activeTab === 'footwear' ? 'active' : ''}`}
            onClick={() => {
              audioSystem.playDialogueBlip();
              setActiveTab('footwear');
            }}
          >
            <span>👟 Footwear</span>
            <span className="wardrobe-tab-count">{WARDROBE_FOOTWEAR.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'presets'}
            className={`wardrobe-tab-btn ${activeTab === 'presets' ? 'active' : ''}`}
            onClick={() => {
              audioSystem.playDialogueBlip();
              setActiveTab('presets');
            }}
          >
            <span>✨ Presets</span>
            <span className="wardrobe-tab-count">{WARDROBE_PRESETS.length}</span>
          </button>
        </div>

        {/* Split View: Live Preview + Clothing Catalog */}
        <div className="wardrobe-body">
          {/* Left: Character Live Preview */}
          <div className="wardrobe-preview-panel">
            <div className="wardrobe-preview-stage">
              <div className="wardrobe-canvas-wrapper">
                <canvas
                  ref={canvasRef}
                  width={128}
                  height={128}
                  className="wardrobe-preview-canvas"
                  aria-label="Rocky live outfit preview"
                />
              </div>

              {/* 4-Direction Rotation Controls */}
              <div className="wardrobe-rotation-controls">
                <button
                  type="button"
                  className={`wardrobe-rotate-btn ${direction === 'left' ? 'active' : ''}`}
                  onClick={() => handleRotate('left')}
                  title="Turn Left"
                >
                  ↶ Left
                </button>
                <button
                  type="button"
                  className={`wardrobe-rotate-btn ${direction === 'down' ? 'active' : ''}`}
                  onClick={() => handleRotate('down')}
                  title="Front View"
                >
                  ▼ Front
                </button>
                <button
                  type="button"
                  className={`wardrobe-rotate-btn ${direction === 'right' ? 'active' : ''}`}
                  onClick={() => handleRotate('right')}
                  title="Turn Right"
                >
                  ↷ Right
                </button>
                <button
                  type="button"
                  className={`wardrobe-rotate-btn ${direction === 'up' ? 'active' : ''}`}
                  onClick={() => handleRotate('up')}
                  title="Back View"
                >
                  ▲ Back
                </button>
              </div>
            </div>

            {/* Currently Selected Summary */}
            <div className="wardrobe-current-summary">
              <div className="wardrobe-summary-title">Selected Outfit</div>
              <div className="wardrobe-summary-item">
                <span className="wardrobe-summary-dot" style={{ backgroundColor: currentTopDef.swatch }} />
                <span>{currentTopDef.name}</span>
              </div>
              <div className="wardrobe-summary-item">
                <span className="wardrobe-summary-dot" style={{ backgroundColor: currentBottomDef.swatch }} />
                <span>{currentBottomDef.name}</span>
              </div>
              <div className="wardrobe-summary-item">
                <span className="wardrobe-summary-dot" style={{ backgroundColor: currentFootwearDef.swatch }} />
                <span>{currentFootwearDef.name}</span>
              </div>
            </div>
          </div>

          {/* Right: Items Catalog */}
          <div className="wardrobe-catalog-panel">
            {activeTab === 'tops' && (
              <div className="wardrobe-items-grid">
                {WARDROBE_TOPS.map((top) => {
                  const isSelected = selectedTop === top.id;
                  return (
                    <div
                      key={top.id}
                      className={`wardrobe-item-card ${isSelected ? 'selected' : ''}`}
                      onClick={() => handleSelectTop(top.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectTop(top.id);
                        }
                      }}
                    >
                      <div className="wardrobe-item-header">
                        <div className="wardrobe-item-title-row">
                          <span className="wardrobe-swatch" style={{ backgroundColor: top.swatch }} />
                          <h4 className="wardrobe-item-name">{top.name}</h4>
                        </div>
                        <span className="wardrobe-item-badge">{top.category}</span>
                      </div>
                      <p className="wardrobe-item-desc">{top.description}</p>
                      <div className="wardrobe-item-footer">
                        <span className="wardrobe-free-tag">✓ UNLOCKED</span>
                        {isSelected && <span className="wardrobe-selected-tag">EQUIPPED</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'bottoms' && (
              <div className="wardrobe-items-grid">
                {WARDROBE_BOTTOMS.map((bot) => {
                  const isSelected = selectedBottom === bot.id;
                  return (
                    <div
                      key={bot.id}
                      className={`wardrobe-item-card ${isSelected ? 'selected' : ''}`}
                      onClick={() => handleSelectBottom(bot.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectBottom(bot.id);
                        }
                      }}
                    >
                      <div className="wardrobe-item-header">
                        <div className="wardrobe-item-title-row">
                          <span className="wardrobe-swatch" style={{ backgroundColor: bot.swatch }} />
                          <h4 className="wardrobe-item-name">{bot.name}</h4>
                        </div>
                        <span className="wardrobe-item-badge">{bot.category}</span>
                      </div>
                      <p className="wardrobe-item-desc">{bot.description}</p>
                      <div className="wardrobe-item-footer">
                        <span className="wardrobe-free-tag">✓ UNLOCKED</span>
                        {isSelected && <span className="wardrobe-selected-tag">EQUIPPED</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'footwear' && (
              <div className="wardrobe-items-grid">
                {WARDROBE_FOOTWEAR.map((foot) => {
                  const isSelected = selectedFootwear === foot.id;
                  return (
                    <div
                      key={foot.id}
                      className={`wardrobe-item-card ${isSelected ? 'selected' : ''}`}
                      onClick={() => handleSelectFootwear(foot.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectFootwear(foot.id);
                        }
                      }}
                    >
                      <div className="wardrobe-item-header">
                        <div className="wardrobe-item-title-row">
                          <span className="wardrobe-swatch" style={{ backgroundColor: foot.swatch }} />
                          <h4 className="wardrobe-item-name">{foot.name}</h4>
                        </div>
                        <span className="wardrobe-item-badge">{foot.category}</span>
                      </div>
                      <p className="wardrobe-item-desc">{foot.description}</p>
                      <div className="wardrobe-item-footer">
                        <span className="wardrobe-free-tag">✓ UNLOCKED</span>
                        {isSelected && <span className="wardrobe-selected-tag">EQUIPPED</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'presets' && (
              <div className="wardrobe-items-grid">
                {WARDROBE_PRESETS.map((preset) => {
                  const isSelected =
                    activePreset === preset.id ||
                    (selectedTop === preset.top &&
                      selectedBottom === preset.bottom &&
                      selectedFootwear === preset.footwear);
                  const pTop = getTop(preset.top);
                  const pBot = getBottom(preset.bottom);
                  const pFoot = getFootwear(preset.footwear);

                  return (
                    <div
                      key={preset.id}
                      className={`wardrobe-item-card ${isSelected ? 'selected' : ''}`}
                      onClick={() => handleSelectPreset(preset)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectPreset(preset);
                        }
                      }}
                    >
                      <div className="wardrobe-item-header">
                        <h4 className="wardrobe-item-name">{preset.name}</h4>
                        <span className="wardrobe-item-badge">{preset.badge}</span>
                      </div>
                      <p className="wardrobe-item-desc">{preset.description}</p>

                      <div className="wardrobe-preset-pieces">
                        <div>👕 {pTop.name}</div>
                        <div>👖 {pBot.name}</div>
                        <div>👟 {pFoot.name}</div>
                      </div>

                      <div className="wardrobe-item-footer">
                        <span className="wardrobe-free-tag">✓ 1-CLICK SET</span>
                        {isSelected && <span className="wardrobe-selected-tag">ACTIVE</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer / Action Bar */}
        <div className="wardrobe-footer">
          <div className="wardrobe-status-note">
            All outfits free & unlocked • Preserved across scenes & saves
          </div>
          <div className="wardrobe-actions">
            <button
              type="button"
              className="wardrobe-btn wardrobe-btn-cancel"
              onClick={handleClose}
            >
              [Esc] Cancel
            </button>
            <button
              type="button"
              className="wardrobe-btn wardrobe-btn-apply"
              onClick={handleApply}
            >
              ✓ APPLY OUTFIT
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
