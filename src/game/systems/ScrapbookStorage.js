/**
 * ScrapbookStorage.js
 * Optional personal couple photo scrapbook persistence (stored separately from core story saves).
 * Never generates fake photographs or portraits — slots stay empty until the user
 * optionally attaches their own real photographs from their device.
 */

export const SCRAPBOOK_STORAGE_KEY = 'our_little_world_scrapbook_v1';

export const SCRAPBOOK_PHOTO_SLOTS = [
  {
    id: 'slot_campus_days',
    title: 'BPUT & CUPGS Days',
    placeholderHint: 'Optional slot — attach a real campus photo',
  },
  {
    id: 'slot_june5_2023',
    title: 'June 5, 2023',
    placeholderHint: 'Optional slot — attach a photo from around June 5, 2023',
  },
  {
    id: 'slot_hanuman_vatika',
    title: 'Hanuman Vatika — First Date',
    placeholderHint: 'Optional slot — attach a photo from Hanuman Vatika',
  },
  {
    id: 'slot_plutone_mall',
    title: 'Plutone Mall — Cinema & Food Court',
    placeholderHint: 'Optional slot — attach a photo from Plutone Mall or movie date',
  },
  {
    id: 'slot_our_little_world',
    title: 'Our Favorite Moment',
    placeholderHint: 'Optional slot — attach any personal couple photo',
  },
];

function detectStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export class ScrapbookStorage {
  constructor(options = {}) {
    this.storage = options.storage !== undefined ? options.storage : detectStorage();
    this.storageKey = options.storageKey || SCRAPBOOK_STORAGE_KEY;
  }

  loadAll() {
    if (!this.storage) return {};
    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
      return parsed;
    } catch {
      return {};
    }
  }

  saveSlot(slotId, { dataUrl, caption = '' }) {
    if (!slotId || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      return { ok: false, reason: 'invalid_image' };
    }
    if (!this.storage) return { ok: false, reason: 'no_storage' };
    try {
      const all = this.loadAll();
      all[slotId] = {
        dataUrl,
        caption: String(caption || '').slice(0, 120),
        attachedAt: new Date().toISOString(),
      };
      this.storage.setItem(this.storageKey, JSON.stringify(all));
      return { ok: true, data: all };
    } catch {
      return { ok: false, reason: 'quota_exceeded' };
    }
  }

  updateCaption(slotId, caption) {
    if (!this.storage || !slotId) return false;
    try {
      const all = this.loadAll();
      if (!all[slotId]) return false;
      all[slotId].caption = String(caption || '').slice(0, 120);
      this.storage.setItem(this.storageKey, JSON.stringify(all));
      return true;
    } catch {
      return false;
    }
  }

  removeSlot(slotId) {
    if (!this.storage || !slotId) return {};
    const all = this.loadAll();
    delete all[slotId];
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(all));
    } catch {
      // Ignore storage errors
    }
    return all;
  }

  /**
   * Replaces all scrapbook photo slots from a validated backup payload.
   * Keeps scrapbook photos strictly isolated in SCRAPBOOK_STORAGE_KEY.
   */
  replaceAll(photosMap = {}) {
    if (!this.storage) return { ok: false, count: 0, reason: 'no_storage' };
    const clean = {};
    if (photosMap && typeof photosMap === 'object' && !Array.isArray(photosMap)) {
      for (const [slotId, entry] of Object.entries(photosMap)) {
        if (
          entry &&
          typeof entry === 'object' &&
          typeof entry.dataUrl === 'string' &&
          entry.dataUrl.startsWith('data:image/')
        ) {
          clean[slotId] = {
            dataUrl: entry.dataUrl,
            caption: String(entry.caption || '').slice(0, 120),
            attachedAt: typeof entry.attachedAt === 'string' ? entry.attachedAt : new Date().toISOString(),
          };
        }
      }
    }

    try {
      if (Object.keys(clean).length === 0) {
        this.storage.removeItem(this.storageKey);
      } else {
        this.storage.setItem(this.storageKey, JSON.stringify(clean));
      }
      return { ok: true, count: Object.keys(clean).length, data: clean };
    } catch {
      return { ok: false, count: 0, reason: 'quota_exceeded' };
    }
  }
}

export const scrapbookStorage = new ScrapbookStorage();
export default scrapbookStorage;
