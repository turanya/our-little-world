/**
 * tests/wardrobe.test.mjs
 *
 * Automated Node.js ESM test suite for Milestone 17:
 * Rocky's Wardrobe & Full Outfit Customization
 */

import assert from 'node:assert/strict';
import {
  WARDROBE_TOPS,
  WARDROBE_BOTTOMS,
  WARDROBE_FOOTWEAR,
  WARDROBE_PRESETS,
  DEFAULT_OUTFIT,
  getTop,
  getBottom,
  getFootwear,
  getPreset,
  getAnyaOutfitComment,
} from '../src/data/wardrobeData.js';
import { StoryManager, createDefaultStoryState } from '../src/game/systems/StoryManager.js';
import {
  createBackupPayload,
  validateBackupInput,
  applyBackupRestore,
} from '../src/game/systems/BackupManager.js';
import {
  generateCustomRockyCanvas,
  ROCKY_BASE_PALETTE,
} from '../src/game/assets/rockySpriteGenerator.js';

class MockStorage {
  constructor() {
    this.store = new Map();
  }
  getItem(k) {
    return this.store.get(k) ?? null;
  }
  setItem(k, v) {
    this.store.set(k, String(v));
  }
  removeItem(k) {
    this.store.delete(k);
  }
  clear() {
    this.store.clear();
  }
}

console.log('--- STARTING MILESTONE 17 TEST SUITE: ROCKY WARDROBE ---');

// ============================================================================
// Test 1: Complete Clothing Catalog Inventory (9 Tops, 8 Bottoms, 4 Footwear, 7 Presets)
// ============================================================================
console.log('Test 1: Complete Clothing Catalog Verification...');
assert.equal(WARDROBE_TOPS.length, 9, 'Must have exactly 9 Tops defined');
assert.equal(WARDROBE_BOTTOMS.length, 8, 'Must have exactly 8 Bottoms defined');
assert.equal(WARDROBE_FOOTWEAR.length, 4, 'Must have exactly 4 Footwear defined');
assert.equal(WARDROBE_PRESETS.length, 7, 'Must have exactly 7 Complete Presets defined');

// Verify all Tops have required structure
const requiredTopIds = [
  'black_tshirt',
  'white_tshirt',
  'navy_tshirt',
  'olive_tshirt',
  'oxford_shirt',
  'white_formal_shirt',
  'black_hoodie',
  'grey_hoodie',
  'maroon_kurta',
];
requiredTopIds.forEach((id) => {
  const item = getTop(id);
  assert.ok(item, `Top "${id}" must exist`);
  assert.equal(item.id, id);
  assert.ok(item.name, `Top "${id}" must have name`);
  assert.ok(item.style, `Top "${id}" must have style`);
  assert.ok(item.palette && item.palette.base, `Top "${id}" must have base palette`);
  assert.ok(item.swatch, `Top "${id}" must have swatch`);
});

// Verify all Bottoms have required structure
const requiredBottomIds = [
  'black_trackpants',
  'grey_trackpants',
  'navy_trackpants',
  'blue_jeans',
  'black_jeans',
  'beige_trousers',
  'formal_trousers',
  'white_pajama',
];
requiredBottomIds.forEach((id) => {
  const item = getBottom(id);
  assert.ok(item, `Bottom "${id}" must exist`);
  assert.equal(item.id, id);
  assert.ok(item.name, `Bottom "${id}" must have name`);
  assert.ok(item.style, `Bottom "${id}" must have style`);
  assert.ok(item.palette && item.palette.base, `Bottom "${id}" must have base palette`);
  assert.ok(item.swatch, `Bottom "${id}" must have swatch`);
});

// Verify all Footwear have required structure
const requiredFootwearIds = [
  'white_sneakers',
  'black_sneakers',
  'formal_shoes',
  'traditional_jutti',
];
requiredFootwearIds.forEach((id) => {
  const item = getFootwear(id);
  assert.ok(item, `Footwear "${id}" must exist`);
  assert.equal(item.id, id);
  assert.ok(item.name, `Footwear "${id}" must have name`);
  assert.ok(item.palette && item.palette.main, `Footwear "${id}" must have main color`);
  assert.ok(item.swatch, `Footwear "${id}" must have swatch`);
});

// Verify all Presets have valid references
const requiredPresetIds = [
  'everyday_casual',
  'college_casual',
  'formal',
  'white_formal',
  'cozy_hoodie',
  'traditional_kurta',
  'smart_casual',
];
requiredPresetIds.forEach((id) => {
  const p = getPreset(id);
  assert.ok(p, `Preset "${id}" must exist`);
  assert.ok(getTop(p.top), `Preset "${id}" top "${p.top}" must exist`);
  assert.ok(getBottom(p.bottom), `Preset "${id}" bottom "${p.bottom}" must exist`);
  assert.ok(getFootwear(p.footwear), `Preset "${id}" footwear "${p.footwear}" must exist`);
});
console.log('  ✓ All 28 clothing items and presets verified with complete palettes and metadata');

// ============================================================================
// Test 2: Default Outfit Configuration
// ============================================================================
console.log('Test 2: Default Outfit Configuration...');
assert.deepEqual(
  DEFAULT_OUTFIT,
  {
    top: 'black_tshirt',
    bottom: 'black_trackpants',
    footwear: 'white_sneakers',
    preset: 'everyday_casual',
  },
  'Default outfit must match everyday casual'
);
const defaultState = createDefaultStoryState();
assert.ok(defaultState.customOutfit, 'Default story state must have customOutfit');
assert.equal(defaultState.customOutfit.top, 'black_tshirt');
console.log('  ✓ Default outfit matches everyday casual');

// ============================================================================
// Test 3: StoryManager Custom Outfit Getters & Setters
// ============================================================================
console.log('Test 3: StoryManager Custom Outfit Getters & Setters...');
const storage = new MockStorage();
const story = new StoryManager({ storage });

assert.deepEqual(story.getCustomOutfit(), DEFAULT_OUTFIT);

let outfitEmitted = null;
const unsub = story.subscribe((type, detail) => {
  if (type === 'outfit') {
    outfitEmitted = detail;
  }
});

// Set custom outfit: Maroon Kurta + White Pajama + Traditional Jutti
const newOutfit = {
  top: 'maroon_kurta',
  bottom: 'white_pajama',
  footwear: 'traditional_jutti',
  preset: 'traditional_kurta',
};
story.setCustomOutfit(newOutfit);

assert.deepEqual(story.getCustomOutfit(), newOutfit);
assert.equal(story.getOutfit(), 'casual', 'Kurta is non-formal in legacy binary classification');
assert.ok(outfitEmitted, 'Must emit outfit change event');
assert.deepEqual(outfitEmitted.customOutfit, newOutfit);

// Set formal preset
story.setCustomOutfit({
  top: 'oxford_shirt',
  bottom: 'formal_trousers',
  footwear: 'formal_shoes',
  preset: 'formal',
});
assert.equal(story.getOutfit(), 'formal', 'Oxford shirt must set legacy outfit to formal');

unsub();
console.log('  ✓ Custom outfit getter, setter, event emission and legacy outfit sync verified');

// ============================================================================
// Test 4: Wardrobe Modal Lock & Interaction State
// ============================================================================
console.log('Test 4: Wardrobe Modal Lock & Interaction State...');
assert.equal(story.isModalOpen(), false);

let wardrobeEventFired = false;
const unsubWardrobe = story.subscribe((type, detail) => {
  if (type === 'wardrobe') {
    wardrobeEventFired = detail.isOpen;
  }
});

story.setWardrobeOpen(true);
assert.equal(story.isWardrobeOpen, true);
assert.equal(story.isModalOpen(), true, 'Wardrobe open must lock game modal state');
assert.equal(wardrobeEventFired, true);

story.setWardrobeOpen(false);
assert.equal(story.isWardrobeOpen, false);
assert.equal(story.isModalOpen(), false);
assert.equal(wardrobeEventFired, false);

unsubWardrobe();
console.log('  ✓ Wardrobe modal open/close correctly synchronizes with isModalOpen()');

// ============================================================================
// Test 5: Save & Reload Persistence
// ============================================================================
console.log('Test 5: Save & Reload Persistence...');
const persistentStorage = new MockStorage();
const storySave = new StoryManager({ storage: persistentStorage });

storySave.setCustomOutfit({
  top: 'black_hoodie',
  bottom: 'blue_jeans',
  footwear: 'black_sneakers',
  preset: null,
});

// Create fresh StoryManager instance reading from same storage
const storyReload = new StoryManager({ storage: persistentStorage });
assert.deepEqual(storyReload.getCustomOutfit(), {
  top: 'black_hoodie',
  bottom: 'blue_jeans',
  footwear: 'black_sneakers',
  preset: null,
});
console.log('  ✓ Custom outfit persists cleanly across game sessions and reloads');

// ============================================================================
// Test 6: Backwards Compatibility Migration for Old Save Files
// ============================================================================
console.log('Test 6: Backwards Compatibility Migration for Old Save Files...');

// Case A: Old save with only outfit: 'formal'
const oldFormalStorage = new MockStorage();
oldFormalStorage.setItem(
  'our_little_world_save_v1',
  JSON.stringify({
    version: 2,
    chapter: { number: 2, title: 'BEE Notes' },
    outfit: 'formal',
  })
);
const storyMigratedFormal = new StoryManager({ storage: oldFormalStorage });
assert.equal(storyMigratedFormal.getOutfit(), 'formal');
assert.deepEqual(storyMigratedFormal.getCustomOutfit(), {
  top: 'oxford_shirt',
  bottom: 'formal_trousers',
  footwear: 'formal_shoes',
  preset: 'formal',
});

// Case B: Old save with only outfit: 'casual'
const oldCasualStorage = new MockStorage();
oldCasualStorage.setItem(
  'our_little_world_save_v1',
  JSON.stringify({
    version: 2,
    chapter: { number: 1, title: 'First Encounters' },
    outfit: 'casual',
  })
);
const storyMigratedCasual = new StoryManager({ storage: oldCasualStorage });
assert.equal(storyMigratedCasual.getOutfit(), 'casual');
assert.deepEqual(storyMigratedCasual.getCustomOutfit(), DEFAULT_OUTFIT);

console.log('  ✓ Legacy saves cleanly migrate to rich custom outfits');

// ============================================================================
// Test 7: BackupManager Export, Validation & Restore
// ============================================================================
console.log('Test 7: BackupManager Export, Validation & Restore...');
const bStory = new StoryManager({ storage: new MockStorage() });
bStory.setCustomOutfit({
  top: 'maroon_kurta',
  bottom: 'white_pajama',
  footwear: 'traditional_jutti',
  preset: 'traditional_kurta',
});

const backup = createBackupPayload(bStory, null);
assert.ok(backup.json.includes('maroon_kurta'), 'Backup must contain custom top');

const validated = validateBackupInput(backup.json);
assert.equal(validated.ok, true, 'Validation must succeed');
assert.ok(validated.normalized.story.customOutfit, 'Normalized story must contain customOutfit');
assert.equal(validated.normalized.story.customOutfit.top, 'maroon_kurta');

const targetStory = new StoryManager({ storage: new MockStorage() });
applyBackupRestore(validated, targetStory, null);
assert.deepEqual(targetStory.getCustomOutfit(), {
  top: 'maroon_kurta',
  bottom: 'white_pajama',
  footwear: 'traditional_jutti',
  preset: 'traditional_kurta',
});
console.log('  ✓ BackupManager seamlessly preserves and restores full wardrobe configuration');

// ============================================================================
// Test 8: Anya Contextual Dialogue Reactions
// ============================================================================
console.log('Test 8: Anya Contextual Dialogue Reactions...');
const kurtaComment = getAnyaOutfitComment({ top: 'maroon_kurta', preset: 'traditional_kurta' });
assert.ok(kurtaComment.includes('kurta-pajama') || kurtaComment.includes('festive'));

const formalComment = getAnyaOutfitComment({ top: 'oxford_shirt', preset: 'formal' });
assert.ok(formalComment.includes('sharp') || formalComment.includes('gentleman'));

const hoodieComment = getAnyaOutfitComment({ top: 'grey_hoodie', preset: 'cozy_hoodie' });
assert.ok(hoodieComment.includes('hoodie') || hoodieComment.includes('cozy'));

const chinosComment = getAnyaOutfitComment({ bottom: 'beige_trousers', preset: 'smart_casual' });
assert.ok(chinosComment.includes('colors') || chinosComment.includes('sharp combination'));

const jeansComment = getAnyaOutfitComment({ bottom: 'blue_jeans' });
assert.ok(jeansComment.includes('jeans') || jeansComment.includes('Plutone Mall'));

const defaultComment = getAnyaOutfitComment(DEFAULT_OUTFIT);
assert.ok(defaultComment.includes('comfort') || defaultComment.includes('campus'));

console.log('  ✓ Anya provides accurate, grounded, non-fabricated reactions for all outfit categories');

// ============================================================================
// Test 9: Procedural Sprite Canvas Generation across All Styles
// ============================================================================
console.log('Test 9: Procedural Sprite Canvas Generation...');
// Test every top style (tshirt, formal_shirt, hoodie, kurta)
const testConfigs = [
  DEFAULT_OUTFIT,
  { top: 'oxford_shirt', bottom: 'formal_trousers', footwear: 'formal_shoes' },
  { top: 'black_hoodie', bottom: 'black_jeans', footwear: 'black_sneakers' },
  { top: 'maroon_kurta', bottom: 'white_pajama', footwear: 'traditional_jutti' },
  { top: 'olive_tshirt', bottom: 'beige_trousers', footwear: 'white_sneakers' },
];

testConfigs.forEach((cfg, idx) => {
  const result = generateCustomRockyCanvas(cfg);
  assert.ok(result.canvas, `Canvas generation ${idx} must return canvas`);
  assert.equal(result.canvas.width, 128, 'Sheet width must be 128 (4 frames x 32px)');
  assert.equal(result.canvas.height, 128, 'Sheet height must be 128 (4 frames x 32px)');
});

// Verify Rocky base palette constants
assert.equal(ROCKY_BASE_PALETTE.skin, '#9b6238', 'Must preserve Indian brown skin tone');
assert.equal(ROCKY_BASE_PALETTE.hair, '#18181b', 'Must preserve straight black hair');
assert.equal(ROCKY_BASE_PALETTE.glassesFrame, '#121215', 'Must preserve dark glasses frame');
assert.equal(ROCKY_BASE_PALETTE.glassesLens, '#c2eaf7', 'Must preserve glasses lens color');

console.log('  ✓ Sprite canvas generated cleanly across all styles with verified base palette');

console.log('\n========================================');
console.log('ALL MILESTONE 17 AUTOMATED TESTS PASSED!');
console.log('========================================\n');
