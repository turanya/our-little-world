/**
 * StoryManager.js
 * Modular story engine for Our Little World.
 * Manages:
 * - Chapter progression (id, number, title, description)
 * - In-game time period ('morning' | 'afternoon' | 'evening') for NPC scheduling
 * - Persistent story flags
 * - Quest tracking with structured objectives & progress
 * - Story memories collection
 * - Conditional & choice-based dialogue resolution
 * - Journal UI pause state synchronization
 * - Safe localStorage save/load with corrupted data recovery
 *
 * Pure ES6 module (zero Phaser runtime dependency) for direct testability.
 */

export const STORY_SAVE_KEY = 'our_little_world_save_v1';
export const STORY_SCHEMA_VERSION = 2;
export const VALID_TIME_PERIODS = ['morning', 'afternoon', 'evening'];

export function createDefaultStoryState() {
  return {
    version: STORY_SCHEMA_VERSION,
    chapter: {
      id: 'chapter_1',
      number: 1,
      title: 'First Encounters',
      description: 'After upgrading from ECE to CSE at CUPGS, Rocky starts noticing Anya across the BPUT campus.',
    },
    timePeriod: 'morning',
    outfit: 'casual', // 'casual' | 'formal' (legacy)
    customOutfit: {
      top: 'black_tshirt',
      bottom: 'black_trackpants',
      footwear: 'white_sneakers',
      preset: 'everyday_casual',
    },
    flags: {},
    quests: {}, // { [questId]: { id, title, description, step, objectives: [{ text, done }], status } }
    memories: {}, // { [memoryId]: { id, title, dateLabel, summary, unlockedAt } }
    savedAt: null,
  };
}

function isPlainObject(val) {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
}

export class StoryManager {
  /**
   * @param {object} [options]
   * @param {Storage|null} [options.storage]
   * @param {string} [options.saveKey]
   */
  constructor(options = {}) {
    this.saveKey = options.saveKey || STORY_SAVE_KEY;
    this.storage = options.storage !== undefined ? options.storage : this.detectStorage();
    this.state = createDefaultStoryState();
    this.listeners = new Set();
    this.isJournalOpen = false;
    this.isWardrobeOpen = false;
    this.activePhoneSession = null; // { eventId, replay: boolean } | null
    this.walkingTogether = false;   // Session toggle; unlocked only when relationship_official === true

    this.load();
  }

  detectStorage() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
    } catch {
      return null;
    }
    return null;
  }

  // =========================================================================
  // UI Modal Lock State (Journal, Phone Messenger & Wardrobe)
  // =========================================================================

  isModalOpen() {
    return Boolean(this.isJournalOpen || this.activePhoneSession || this.isWardrobeOpen);
  }

  setJournalOpen(isOpen) {
    const next = Boolean(isOpen);
    if (this.isJournalOpen === next) return;
    this.isJournalOpen = next;
    this.emitChange('journal', { isOpen: next, modalOpen: this.isModalOpen() });
  }

  setWardrobeOpen(isOpen) {
    const next = Boolean(isOpen);
    if (this.isWardrobeOpen === next) return;
    this.isWardrobeOpen = next;
    this.emitChange('wardrobe', { isOpen: next, modalOpen: this.isModalOpen() });
  }

  openPhoneSession(eventId, { replay = false } = {}) {
    this.activePhoneSession = { eventId: String(eventId), replay: Boolean(replay) };
    this.emitChange('phone', {
      isOpen: true,
      eventId: this.activePhoneSession.eventId,
      replay: this.activePhoneSession.replay,
      modalOpen: this.isModalOpen(),
    });
  }

  closePhoneSession() {
    if (!this.activePhoneSession) return;
    this.activePhoneSession = null;
    this.emitChange('phone', { isOpen: false, modalOpen: this.isModalOpen() });
  }

  // =========================================================================
  // Campus Walk-Together Mode (Unlocked after relationship_official === true)
  // =========================================================================

  isWalkTogetherUnlocked() {
    return this.hasFlag('relationship_official');
  }

  isWalkTogetherActive() {
    return Boolean(this.walkingTogether && this.isWalkTogetherUnlocked());
  }

  setWalkTogether(active) {
    if (!this.isWalkTogetherUnlocked()) {
      this.walkingTogether = false;
      return false;
    }
    const next = Boolean(active);
    if (this.walkingTogether === next) return next;
    this.walkingTogether = next;
    this.emitChange('walk_together', { active: next });
    return next;
  }

  toggleWalkTogether() {
    if (!this.isWalkTogetherUnlocked()) return false;
    return this.setWalkTogether(!this.walkingTogether);
  }

  // =========================================================================
  // Magical Firefly Guidance Toggle
  // =========================================================================

  isFireflyGuidanceEnabled() {
    // Defaults to true (opt-out) unless explicitly disabled
    return this.getFlag('firefly_guidance_disabled') !== true;
  }

  setFireflyGuidanceEnabled(enabled) {
    const disabled = !Boolean(enabled);
    this.setFlag('firefly_guidance_disabled', disabled);
    this.emitChange('firefly_guidance', { enabled: !disabled });
    return !disabled;
  }

  toggleFireflyGuidance() {
    return this.setFireflyGuidanceEnabled(!this.isFireflyGuidanceEnabled());
  }

  // =========================================================================
  // Chapter Progression & In-Game Time
  // =========================================================================

  getChapter() {
    return { ...this.state.chapter };
  }

  setChapter({ id, number, title, description = '' }) {
    if (!id || typeof number !== 'number') return false;
    this.state.chapter = {
      id: String(id),
      number,
      title: String(title || `Chapter ${number}`),
      description: String(description || this.state.chapter.description || ''),
    };
    this.emitChange('chapter');
    this.save();
    return true;
  }

  advanceChapter(nextTitle = null, nextDescription = '') {
    const nextNum = (this.state.chapter?.number || 1) + 1;
    return this.setChapter({
      id: `chapter_${nextNum}`,
      number: nextNum,
      title: nextTitle || `Chapter ${nextNum}`,
      description: nextDescription,
    });
  }

  getTimePeriod() {
    return VALID_TIME_PERIODS.includes(this.state.timePeriod)
      ? this.state.timePeriod
      : 'morning';
  }

  getNextTimePeriod() {
    const current = this.getTimePeriod();
    const idx = VALID_TIME_PERIODS.indexOf(current);
    return VALID_TIME_PERIODS[(idx + 1) % VALID_TIME_PERIODS.length];
  }

  setTimePeriod(period) {
    if (!VALID_TIME_PERIODS.includes(period)) return false;
    this.state.timePeriod = period;
    this.emitChange('time', { period });
    this.save();
    return true;
  }

  advanceTimePeriod() {
    const from = this.getTimePeriod();
    const to = this.getNextTimePeriod();
    this.state.timePeriod = to;
    this.emitChange('time', { from, period: to, rested: true });
    this.save();
    return to;
  }

  // =========================================================================
  // Outfit Persistence & Milestone 17 Customization
  // =========================================================================

  getOutfit() {
    return this.state.outfit === 'formal' ? 'formal' : 'casual';
  }

  setOutfit(outfit) {
    const normalized = outfit === 'formal' ? 'formal' : 'casual';
    this.state.outfit = normalized;
    this.setFlag('rocky_outfit', normalized);

    // Sync custom outfit representation
    if (normalized === 'formal') {
      this.state.customOutfit = {
        top: 'oxford_shirt',
        bottom: 'formal_trousers',
        footwear: 'formal_shoes',
        preset: 'formal',
      };
    } else {
      this.state.customOutfit = {
        top: 'olive_tshirt',
        bottom: 'black_trackpants',
        footwear: 'white_sneakers',
        preset: 'everyday_casual',
      };
    }

    this.save();
    this.emitChange('outfit', {
      outfit: normalized,
      customOutfit: { ...this.state.customOutfit },
    });
    return normalized;
  }

  getCustomOutfit() {
    if (!this.state.customOutfit || typeof this.state.customOutfit !== 'object') {
      return {
        top: 'black_tshirt',
        bottom: 'black_trackpants',
        footwear: 'white_sneakers',
        preset: 'everyday_casual',
      };
    }
    return {
      top: this.state.customOutfit.top || 'black_tshirt',
      bottom: this.state.customOutfit.bottom || 'black_trackpants',
      footwear: this.state.customOutfit.footwear || 'white_sneakers',
      preset: this.state.customOutfit.preset || null,
    };
  }

  setCustomOutfit(customOutfit) {
    if (!customOutfit || typeof customOutfit !== 'object') return null;

    const normalized = {
      top: String(customOutfit.top || 'black_tshirt'),
      bottom: String(customOutfit.bottom || 'black_trackpants'),
      footwear: String(customOutfit.footwear || 'white_sneakers'),
      preset: customOutfit.preset ? String(customOutfit.preset) : null,
    };

    this.state.customOutfit = normalized;

    // Maintain backwards compatibility with legacy binary 'casual'/'formal'
    if (
      normalized.top === 'oxford_shirt' ||
      normalized.top === 'white_formal_shirt' ||
      normalized.preset === 'formal' ||
      normalized.preset === 'white_formal'
    ) {
      this.state.outfit = 'formal';
      this.setFlag('rocky_outfit', 'formal');
    } else {
      this.state.outfit = 'casual';
      this.setFlag('rocky_outfit', 'casual');
    }

    this.save();
    this.emitChange('outfit', {
      outfit: this.state.outfit,
      customOutfit: { ...normalized },
    });
    return normalized;
  }

  // =========================================================================
  // Persistent Story Flags
  // =========================================================================

  setFlag(key, value = true) {
    if (typeof key !== 'string' || !key.trim()) return;
    this.state.flags[key] = value;
    this.emitChange('flag', { key, value });
    this.save();
  }

  getFlag(key, defaultValue = undefined) {
    return Object.prototype.hasOwnProperty.call(this.state.flags, key)
      ? this.state.flags[key]
      : defaultValue;
  }

  hasFlag(key) {
    return Boolean(this.state.flags[key]);
  }

  incrementFlag(key, amount = 1) {
    const current = Number(this.getFlag(key, 0)) || 0;
    const next = current + amount;
    this.setFlag(key, next);
    return next;
  }

  // =========================================================================
  // Quest Tracking (Objectives & Progress)
  // =========================================================================

  startQuest({ id, title, description = '', step = '', objectives = [] }) {
    if (!id || !title) return null;
    if (this.state.quests[id]?.status === 'completed') {
      return this.state.quests[id];
    }
    const normalizedObjectives = Array.isArray(objectives)
      ? objectives
          .filter((o) => o && typeof o.text === 'string')
          .map((o) => ({ text: o.text, done: Boolean(o.done) }))
      : [];

    this.state.quests[id] = {
      id: String(id),
      title: String(title),
      description: String(description),
      step: String(step || description),
      objectives: normalizedObjectives,
      status: 'active',
    };
    this.emitChange('quest', { id, status: 'active' });
    this.save();
    return this.state.quests[id];
  }

  updateQuestStep(questId, stepText, completedObjectiveIndex = -1) {
    const q = this.state.quests[questId];
    if (!q || q.status === 'completed') return false;
    q.step = String(stepText);
    if (
      completedObjectiveIndex >= 0 &&
      Array.isArray(q.objectives) &&
      q.objectives[completedObjectiveIndex]
    ) {
      q.objectives[completedObjectiveIndex].done = true;
    }
    this.emitChange('quest', { id: questId, step: q.step });
    this.save();
    return true;
  }

  completeQuest(questId) {
    const q = this.state.quests[questId];
    if (!q) return false;
    q.status = 'completed';
    if (Array.isArray(q.objectives)) {
      q.objectives.forEach((o) => { o.done = true; });
    }
    this.emitChange('quest', { id: questId, status: 'completed' });
    this.save();
    return true;
  }

  getQuestStatus(questId) {
    return this.state.quests[questId]?.status || 'not_started';
  }

  getActiveQuests() {
    return Object.values(this.state.quests).filter((q) => q.status === 'active');
  }

  getCompletedQuests() {
    return Object.values(this.state.quests).filter((q) => q.status === 'completed');
  }

  // =========================================================================
  // Story Memories Collection
  // =========================================================================

  unlockMemory({ id, title, dateLabel = '', summary = '' }) {
    if (!id || !title) return null;
    if (this.state.memories[id]) {
      return this.state.memories[id];
    }
    this.state.memories[id] = {
      id: String(id),
      title: String(title),
      dateLabel: String(dateLabel || ''),
      summary: String(summary || ''),
      unlockedAt: new Date().toISOString(),
    };
    this.emitChange('memory', { id, title });
    this.save();
    return this.state.memories[id];
  }

  hasMemory(id) {
    return Boolean(this.state.memories[id]);
  }

  getMemories() {
    return Object.values(this.state.memories);
  }

  // =========================================================================
  // Conditional & Choice-Based Dialogue Resolution
  // =========================================================================

  evaluateCondition(condition) {
    if (!condition) return true;
    if (typeof condition === 'function') {
      try {
        return Boolean(condition(this));
      } catch {
        return false;
      }
    }
    if (isPlainObject(condition)) {
      if (condition.hasFlag && !this.hasFlag(condition.hasFlag)) return false;
      if (condition.notFlag && this.hasFlag(condition.notFlag)) return false;
      if (condition.hasMemory && !this.hasMemory(condition.hasMemory)) return false;
      if (condition.notMemory && this.hasMemory(condition.notMemory)) return false;
      if (condition.flag !== undefined) {
        if (this.getFlag(condition.flag) !== condition.equals) return false;
      }
      if (typeof condition.minChapter === 'number' && this.state.chapter.number < condition.minChapter) {
        return false;
      }
      if (condition.questStatus && isPlainObject(condition.questStatus)) {
        if (this.getQuestStatus(condition.questStatus.id) !== condition.questStatus.status) {
          return false;
        }
      }
      return true;
    }
    return true;
  }

  resolveDialogue(entries) {
    if (!entries) return [];
    const list = Array.isArray(entries) ? entries : [entries];
    const resolved = [];

    for (const entry of list) {
      if (typeof entry === 'string') {
        resolved.push({ text: entry, choices: null });
      } else if (isPlainObject(entry)) {
        if (!this.evaluateCondition(entry.condition)) continue;

        let choices = null;
        if (Array.isArray(entry.choices)) {
          const validChoices = entry.choices.filter(
            (c) => isPlainObject(c) && this.evaluateCondition(c.condition)
          );
          if (validChoices.length > 0) {
            choices = validChoices;
          }
        }

        resolved.push({
          text: String(entry.text || ''),
          speaker: entry.speaker || null,
          choices,
          setFlags: isPlainObject(entry.setFlags) ? entry.setFlags : null,
          unlockMemory: isPlainObject(entry.unlockMemory) ? entry.unlockMemory : null,
          onEnter: typeof entry.onEnter === 'function' ? entry.onEnter : null,
        });
      }
    }

    return resolved;
  }

  applyChoiceEffects(choice) {
    if (!isPlainObject(choice)) return [];

    if (isPlainObject(choice.setFlags)) {
      Object.entries(choice.setFlags).forEach(([k, v]) => {
        this.setFlag(k, v);
      });
    }
    if (choice.unlockMemory) {
      this.unlockMemory(choice.unlockMemory);
    }
    if (choice.setTimePeriod) {
      this.setTimePeriod(choice.setTimePeriod);
    }
    if (choice.startQuest) {
      this.startQuest(choice.startQuest);
    }
    if (choice.completeQuest) {
      this.completeQuest(choice.completeQuest);
    }
    if (typeof choice.onSelect === 'function') {
      choice.onSelect(this);
    }

    return choice.next ? this.resolveDialogue(choice.next) : [];
  }

  // =========================================================================
  // Safe Save / Load (localStorage with Corrupted Data Protection)
  // =========================================================================

  getSavedAt() {
    return this.state.savedAt;
  }

  /**
   * Returns true if a valid persisted save record currently exists in storage.
   * Used by MainMenuScene to decide between Continue vs New Journey UX.
   */
  hasSavedGame() {
    if (!this.storage) return false;
    try {
      const raw = this.storage.getItem(this.saveKey);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return isPlainObject(parsed) && (
        Boolean(parsed.savedAt) ||
        (isPlainObject(parsed.memories) && Object.keys(parsed.memories).length > 0) ||
        (isPlainObject(parsed.quests) && Object.keys(parsed.quests).length > 0) ||
        (isPlainObject(parsed.flags) && Object.keys(parsed.flags).length > 0)
      );
    } catch {
      return false;
    }
  }

  save() {
    if (!this.storage) return false;
    try {
      const payload = {
        ...this.state,
        version: STORY_SCHEMA_VERSION,
        savedAt: new Date().toISOString(),
      };
      this.state.savedAt = payload.savedAt;
      this.storage.setItem(this.saveKey, JSON.stringify(payload));
      this.emitChange('save', { savedAt: payload.savedAt });
      return true;
    } catch {
      return false;
    }
  }

  load() {
    const defaults = createDefaultStoryState();
    if (!this.storage) {
      this.state = defaults;
      return { loaded: false, recovered: false, reason: 'no_storage' };
    }

    try {
      const raw = this.storage.getItem(this.saveKey);
      if (!raw) {
        this.state = defaults;
        return { loaded: false, recovered: false, reason: 'missing' };
      }

      const parsed = JSON.parse(raw);
      if (!isPlainObject(parsed)) {
        this.state = defaults;
        return { loaded: false, recovered: true, reason: 'corrupted_root' };
      }

      const chapter = isPlainObject(parsed.chapter) && typeof parsed.chapter.number === 'number'
        ? {
            id: typeof parsed.chapter.id === 'string' ? parsed.chapter.id : defaults.chapter.id,
            number: parsed.chapter.number,
            title: typeof parsed.chapter.title === 'string' ? parsed.chapter.title : defaults.chapter.title,
            description: typeof parsed.chapter.description === 'string'
              ? parsed.chapter.description
              : defaults.chapter.description,
          }
        : defaults.chapter;

      const timePeriod = VALID_TIME_PERIODS.includes(parsed.timePeriod)
        ? parsed.timePeriod
        : defaults.timePeriod;
      const outfit = parsed.outfit === 'formal' ? 'formal' : 'casual';

      // Migrate or restore full Milestone 17 custom outfit
      let customOutfit = defaults.customOutfit;
      if (isPlainObject(parsed.customOutfit) && typeof parsed.customOutfit.top === 'string') {
        customOutfit = {
          top: parsed.customOutfit.top,
          bottom: parsed.customOutfit.bottom || 'black_trackpants',
          footwear: parsed.customOutfit.footwear || 'white_sneakers',
          preset: parsed.customOutfit.preset || null,
        };
      } else if (outfit === 'formal') {
        customOutfit = {
          top: 'oxford_shirt',
          bottom: 'formal_trousers',
          footwear: 'formal_shoes',
          preset: 'formal',
        };
      }

      const flags = isPlainObject(parsed.flags) ? { ...parsed.flags } : {};

      const quests = {};
      if (isPlainObject(parsed.quests)) {
        for (const [qid, qval] of Object.entries(parsed.quests)) {
          if (isPlainObject(qval) && typeof qval.title === 'string') {
            const objectives = Array.isArray(qval.objectives)
              ? qval.objectives
                  .filter((o) => isPlainObject(o) && typeof o.text === 'string')
                  .map((o) => ({ text: o.text, done: Boolean(o.done) }))
              : [];
            quests[qid] = {
              id: typeof qval.id === 'string' ? qval.id : qid,
              title: qval.title,
              description: typeof qval.description === 'string' ? qval.description : '',
              step: typeof qval.step === 'string' ? qval.step : '',
              objectives,
              status: qval.status === 'completed' ? 'completed' : 'active',
            };
          }
        }
      }

      const memories = {};
      if (isPlainObject(parsed.memories)) {
        for (const [mid, mval] of Object.entries(parsed.memories)) {
          if (isPlainObject(mval) && typeof mval.title === 'string') {
            memories[mid] = {
              id: typeof mval.id === 'string' ? mval.id : mid,
              title: mval.title,
              dateLabel: typeof mval.dateLabel === 'string' ? mval.dateLabel : '',
              summary: typeof mval.summary === 'string' ? mval.summary : '',
              unlockedAt: typeof mval.unlockedAt === 'string' ? mval.unlockedAt : null,
            };
          }
        }
      }

      this.state = {
        version: STORY_SCHEMA_VERSION,
        chapter,
        timePeriod,
        outfit,
        customOutfit,
        flags,
        quests,
        memories,
        savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : null,
      };

      return { loaded: true, recovered: false, reason: 'ok' };
    } catch {
      this.state = defaults;
      return { loaded: false, recovered: true, reason: 'corrupted_json' };
    }
  }

  /**
   * Imports a validated story state snapshot (used by BackupManager restore).
   * Persists cleanly and notifies all listeners without losing save compatibility.
   */
  importState(nextState) {
    if (!isPlainObject(nextState)) return false;
    const defaults = createDefaultStoryState();

    const chapter = isPlainObject(nextState.chapter) && typeof nextState.chapter.number === 'number'
      ? {
          id: typeof nextState.chapter.id === 'string' ? nextState.chapter.id : defaults.chapter.id,
          number: nextState.chapter.number,
          title: typeof nextState.chapter.title === 'string' ? nextState.chapter.title : defaults.chapter.title,
          description: typeof nextState.chapter.description === 'string'
            ? nextState.chapter.description
            : defaults.chapter.description,
        }
      : defaults.chapter;

    const timePeriod = VALID_TIME_PERIODS.includes(nextState.timePeriod)
      ? nextState.timePeriod
      : defaults.timePeriod;
    const outfit = nextState.outfit === 'formal' ? 'formal' : 'casual';

    let customOutfit = defaults.customOutfit;
    if (isPlainObject(nextState.customOutfit) && typeof nextState.customOutfit.top === 'string') {
      customOutfit = {
        top: nextState.customOutfit.top,
        bottom: nextState.customOutfit.bottom || 'black_trackpants',
        footwear: nextState.customOutfit.footwear || 'white_sneakers',
        preset: nextState.customOutfit.preset || null,
      };
    } else if (outfit === 'formal') {
      customOutfit = {
        top: 'oxford_shirt',
        bottom: 'formal_trousers',
        footwear: 'formal_shoes',
        preset: 'formal',
      };
    }

    const flags = isPlainObject(nextState.flags) ? { ...nextState.flags } : {};

    const quests = {};
    if (isPlainObject(nextState.quests)) {
      for (const [qid, qval] of Object.entries(nextState.quests)) {
        if (isPlainObject(qval) && typeof qval.title === 'string') {
          const objectives = Array.isArray(qval.objectives)
            ? qval.objectives
                .filter((o) => isPlainObject(o) && typeof o.text === 'string')
                .map((o) => ({ text: o.text, done: Boolean(o.done) }))
            : [];
          quests[qid] = {
            id: typeof qval.id === 'string' ? qval.id : qid,
            title: qval.title,
            description: typeof qval.description === 'string' ? qval.description : '',
            step: typeof qval.step === 'string' ? qval.step : '',
            objectives,
            status: qval.status === 'completed' ? 'completed' : 'active',
          };
        }
      }
    }

    const memories = {};
    if (isPlainObject(nextState.memories)) {
      for (const [mid, mval] of Object.entries(nextState.memories)) {
        if (isPlainObject(mval) && typeof mval.title === 'string') {
          memories[mid] = {
            id: typeof mval.id === 'string' ? mval.id : mid,
            title: mval.title,
            dateLabel: typeof mval.dateLabel === 'string' ? mval.dateLabel : '',
            summary: typeof mval.summary === 'string' ? mval.summary : '',
            unlockedAt: typeof mval.unlockedAt === 'string' ? mval.unlockedAt : null,
          };
        }
      }
    }

    this.state = {
      version: STORY_SCHEMA_VERSION,
      chapter,
      timePeriod,
      outfit,
      customOutfit,
      flags,
      quests,
      memories,
      savedAt: typeof nextState.savedAt === 'string' ? nextState.savedAt : new Date().toISOString(),
    };
    this.walkingTogether = false;
    this.activePhoneSession = null;
    this.isWardrobeOpen = false;

    this.save();
    this.emitChange('chapter');
    this.emitChange('time', { period: this.state.timePeriod });
    this.emitChange('outfit', { customOutfit: { ...customOutfit }, outfit });
    this.emitChange('restore');
    return true;
  }

  reset() {
    this.state = createDefaultStoryState();
    this.walkingTogether = false;
    this.activePhoneSession = null;
    this.isWardrobeOpen = false;
    if (this.storage) {
      try {
        this.storage.removeItem(this.saveKey);
      } catch {
        // Ignore storage errors
      }
    }
    this.emitChange('reset');
  }

  subscribe(fn) {
    if (typeof fn === 'function') {
      this.listeners.add(fn);
    }
    return () => this.listeners.delete(fn);
  }

  get quests() {
    return this.state.quests;
  }

  get memories() {
    return this.state.memories;
  }

  get flags() {
    return this.state.flags;
  }

  emitChange(type, detail = null) {
    for (const fn of this.listeners) {
      try {
        fn(type, detail, this.state);
      } catch {
        // Isolate subscriber errors
      }
    }
  }
}

export const storyManager = new StoryManager();
if (typeof window !== 'undefined') {
  window.__STORY_MANAGER__ = storyManager;
}
export default storyManager;
