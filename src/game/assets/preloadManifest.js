/**
 * preloadManifest.js
 * Ordered list of procedural asset generation steps and pure progress math
 * for PreloadScene's pixel-art loading bar.
 */

import {
  generateRockySpriteSheet,
  generateRockyFormalSpriteSheet,
  generateAnyaSpriteSheet,
  generateEnvironmentAssets,
  generateBPUTCampusAssets,
  generateInteriorAssets,
  generateBackgroundStudentTextures,
  generateHanumanVatikaAssets,
  generatePlutoneMallAssets,
} from './assetGenerator.js';

export const PRELOAD_TASKS = [
  { id: 'rocky_casual', label: 'Drawing Rocky (Casual)...', run: generateRockySpriteSheet },
  { id: 'rocky_formal', label: 'Drawing Rocky (Formal)...', run: generateRockyFormalSpriteSheet },
  { id: 'anya_npc', label: 'Drawing Anya...', run: generateAnyaSpriteSheet },
  { id: 'core_env', label: 'Building Environment Tiles...', run: generateEnvironmentAssets },
  { id: 'bput_campus', label: 'Mapping BPUT Campus...', run: generateBPUTCampusAssets },
  { id: 'interiors', label: 'Furnishing CUPGS, Canteen & Himalaya Hall...', run: generateInteriorAssets },
  { id: 'ambient_students', label: 'Preparing Campus Students...', run: generateBackgroundStudentTextures },
  { id: 'hanuman_vatika', label: 'Crafting Hanuman Vatika Gardens...', run: generateHanumanVatikaAssets },
  { id: 'plutone_mall', label: 'Building Plutone Mall & Cinema...', run: generatePlutoneMallAssets },
];

/**
 * Pure loading progress calculation clamped cleanly to [0..1] / [0..100].
 * @param {number} completedSteps
 * @param {number} totalSteps
 */
export function computePreloadProgress(completedSteps, totalSteps) {
  const safeTotal = Math.max(1, Number(totalSteps) || 1);
  const safeCompleted = Math.max(0, Math.min(safeTotal, Number(completedSteps) || 0));
  const ratio = safeCompleted / safeTotal;
  return {
    completed: safeCompleted,
    total: safeTotal,
    ratio,
    percent: Math.round(ratio * 100),
  };
}
