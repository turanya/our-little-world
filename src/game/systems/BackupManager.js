/**
 * BackupManager.js
 * Exports, validates, previews, and restores complete Our Little World backups
 * (story progress, chapters, quests, memories, flags, outfits + personal
 * scrapbook photos & captions) while keeping story saves and photo scrapbook
 * cleanly separated inside localStorage.
 *
 * Pure ES6 module (zero Phaser/DOM dependency) for direct automated testing.
 */

import { VALID_TIME_PERIODS, STORY_SCHEMA_VERSION } from './StoryManager.js';

export const BACKUP_FORMAT_ID = 'our_little_world_backup';
export const BACKUP_FORMAT_VERSION = 1;

function isPlainObject(val) {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
}

/**
 * Builds a complete, portable JSON backup containing story state + scrapbook photos.
 */
export function createBackupPayload(story, scrapbook) {
  const exportedAt = new Date().toISOString();
  const dateStamp = exportedAt.slice(0, 10);
  const rawStory = story?.state ? JSON.parse(JSON.stringify(story.state)) : {};
  const rawScrapbook = scrapbook && typeof scrapbook.loadAll === 'function'
    ? JSON.parse(JSON.stringify(scrapbook.loadAll()))
    : {};

  const payload = {
    format: BACKUP_FORMAT_ID,
    backupVersion: BACKUP_FORMAT_VERSION,
    app: 'Our Little World',
    exportedAt,
    story: {
      ...rawStory,
      version: STORY_SCHEMA_VERSION,
    },
    scrapbook: rawScrapbook,
  };

  return {
    payload,
    json: JSON.stringify(payload, null, 2),
    filename: `our-little-world-backup-${dateStamp}.json`,
  };
}

/**
 * Validates raw JSON text (or an object) before any existing save data is touched.
 * Rejects corrupted, incomplete, unsupported, or malformed backup files cleanly.
 */
export function validateBackupInput(rawInput) {
  let parsed = rawInput;

  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return { ok: false, error: 'The selected backup file is empty.' };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return { ok: false, error: 'Corrupted backup file — could not parse JSON.' };
    }
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Invalid backup structure — expected a JSON object.' };
  }

  if (parsed.format !== BACKUP_FORMAT_ID) {
    return {
      ok: false,
      error: 'Unsupported file format — this is not an Our Little World backup.',
    };
  }

  if (
    typeof parsed.backupVersion !== 'number' ||
    !Number.isInteger(parsed.backupVersion) ||
    parsed.backupVersion < 1 ||
    parsed.backupVersion > BACKUP_FORMAT_VERSION
  ) {
    return {
      ok: false,
      error: `Unsupported backup version (${String(parsed.backupVersion)}). Expected version ${BACKUP_FORMAT_VERSION}.`,
    };
  }

  const story = parsed.story;
  if (!isPlainObject(story)) {
    return { ok: false, error: 'Incomplete backup — missing story progress data.' };
  }

  if (
    !isPlainObject(story.chapter) ||
    typeof story.chapter.number !== 'number' ||
    story.chapter.number < 1 ||
    typeof story.chapter.title !== 'string' ||
    !story.chapter.title.trim()
  ) {
    return { ok: false, error: 'Incomplete backup — missing valid chapter information.' };
  }

  if (story.timePeriod !== undefined && !VALID_TIME_PERIODS.includes(story.timePeriod)) {
    return { ok: false, error: `Invalid time period in backup (${String(story.timePeriod)}).` };
  }

  if (story.flags !== undefined && !isPlainObject(story.flags)) {
    return { ok: false, error: 'Corrupted backup — story flags must be an object.' };
  }
  if (story.quests !== undefined && !isPlainObject(story.quests)) {
    return { ok: false, error: 'Corrupted backup — quests must be an object.' };
  }
  if (story.memories !== undefined && !isPlainObject(story.memories)) {
    return { ok: false, error: 'Corrupted backup — memories must be an object.' };
  }

  // Validate optional scrapbook photos (if present)
  const cleanScrapbook = {};
  if (parsed.scrapbook !== undefined) {
    if (!isPlainObject(parsed.scrapbook)) {
      return { ok: false, error: 'Corrupted backup — scrapbook data must be an object.' };
    }
    for (const [slotId, item] of Object.entries(parsed.scrapbook)) {
      if (!isPlainObject(item)) {
        return { ok: false, error: `Corrupted scrapbook entry for slot "${slotId}".` };
      }
      if (typeof item.dataUrl !== 'string' || !item.dataUrl.startsWith('data:image/')) {
        return {
          ok: false,
          error: `Unsupported or invalid photo data in scrapbook slot "${slotId}".`,
        };
      }
      cleanScrapbook[slotId] = {
        dataUrl: item.dataUrl,
        caption: typeof item.caption === 'string' ? item.caption.slice(0, 120) : '',
        attachedAt: typeof item.attachedAt === 'string' ? item.attachedAt : null,
      };
    }
  }

  const normalizedStory = {
    version: STORY_SCHEMA_VERSION,
    chapter: {
      id: typeof story.chapter.id === 'string' ? story.chapter.id : `chapter_${story.chapter.number}`,
      number: story.chapter.number,
      title: story.chapter.title.trim(),
      description: typeof story.chapter.description === 'string' ? story.chapter.description : '',
    },
    timePeriod: VALID_TIME_PERIODS.includes(story.timePeriod) ? story.timePeriod : 'morning',
    outfit: story.outfit === 'formal' ? 'formal' : 'casual',
    customOutfit: isPlainObject(story.customOutfit) ? { ...story.customOutfit } : undefined,
    flags: isPlainObject(story.flags) ? { ...story.flags } : {},
    quests: isPlainObject(story.quests) ? JSON.parse(JSON.stringify(story.quests)) : {},
    memories: isPlainObject(story.memories) ? JSON.parse(JSON.stringify(story.memories)) : {},
    savedAt: typeof story.savedAt === 'string' ? story.savedAt : parsed.exportedAt || new Date().toISOString(),
  };

  const questValues = Object.values(normalizedStory.quests);
  const preview = {
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : null,
    chapterNumber: normalizedStory.chapter.number,
    chapterTitle: normalizedStory.chapter.title,
    timePeriod: normalizedStory.timePeriod,
    outfit: normalizedStory.outfit,
    memoriesCount: Object.keys(normalizedStory.memories).length,
    activeQuestsCount: questValues.filter((q) => q && q.status !== 'completed').length,
    completedQuestsCount: questValues.filter((q) => q && q.status === 'completed').length,
    photoCount: Object.keys(cleanScrapbook).length,
  };

  return {
    ok: true,
    normalized: {
      story: normalizedStory,
      scrapbook: cleanScrapbook,
    },
    preview,
  };
}

/**
 * Applies an already-validated backup cleanly to StoryManager & ScrapbookStorage.
 * Never mutates existing saves if validation did not succeed.
 */
export function applyBackupRestore(validationResult, story, scrapbook) {
  if (!validationResult || !validationResult.ok || !validationResult.normalized) {
    return { ok: false, error: 'Cannot restore an unvalidated backup.' };
  }
  if (!story || typeof story.importState !== 'function') {
    return { ok: false, error: 'Story manager unavailable.' };
  }

  const storyOk = story.importState(validationResult.normalized.story);
  if (!storyOk) {
    return { ok: false, error: 'Failed to restore story progress.' };
  }

  let scrapbookResult = { ok: true, count: 0 };
  if (scrapbook && typeof scrapbook.replaceAll === 'function') {
    scrapbookResult = scrapbook.replaceAll(validationResult.normalized.scrapbook);
  }

  return {
    ok: true,
    storyRestored: true,
    scrapbookRestored: scrapbookResult.ok,
    photosRestored: scrapbookResult.count || 0,
    scrapbookWarning: scrapbookResult.ok
      ? null
      : 'Story progress restored, but personal photos exceeded browser storage quota.',
  };
}
