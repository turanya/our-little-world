/**
 * rockySpriteGenerator.js
 *
 * Milestone 17: Rocky's Wardrobe & Full Outfit Customization
 *
 * Dynamic pixel-art sprite generator for Rocky supporting all 9 Tops,
 * 8 Bottoms, 4 Footwear, and 7 Complete Presets.
 *
 * Generates:
 * 1. 128x128 16-frame Phaser sprite sheets (4 cols x 4 rows of 32x32 frames)
 *    Row 0: Down (frames 0..3)
 *    Row 1: Left (frames 4..7)
 *    Row 2: Right (frames 8..11)
 *    Row 3: Up (frames 12..15)
 * 2. Standalone crisp HTML5 2D canvas previews for the Wardrobe UI
 *
 * Always preserves Rocky's core physical identity:
 * - 5'11" athletic build with broad shoulders
 * - Indian brown skin tone (#9b6238)
 * - Straight black hair (#18181b)
 * - Glasses with dark frames (#121215) & light blue tint (#c2eaf7)
 */

import { getTop, getBottom, getFootwear, DEFAULT_OUTFIT } from '../../data/wardrobeData.js';

// Rocky's constant physical appearance
export const ROCKY_BASE_PALETTE = {
  skin: '#9b6238',
  skinShadow: '#7d4822',
  skinLight: '#b57745',
  hair: '#18181b',
  hairLight: '#30323a',
  hairDark: '#0e0e11',
  glassesFrame: '#121215',
  glassesLens: '#c2eaf7',
  glassesGlint: '#ffffff',
  eyes: '#24180f',
  watch: '#d4af37',
  belt: '#362114',
  buckle: '#d4af37',
};

/**
 * Creates an in-memory HTML canvas or mock for node environments.
 */
function createPixelCanvas(width, height) {
  if (typeof document !== 'undefined' && document.createElement) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
    }
    return { canvas, ctx };
  }
  // Headless fallback
  return {
    canvas: { width, height },
    ctx: {
      fillStyle: '',
      fillRect: () => {},
      clearRect: () => {},
      drawImage: () => {},
      getImageData: () => ({ data: new Uint8ClampedArray(width * height * 4) }),
    },
  };
}

/**
 * Renders all 16 frames of Rocky in the specified outfit onto a 128x128 canvas.
 * @param {object} outfitConfig - { top, bottom, footwear }
 * @returns {{ canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D }}
 */
export function generateCustomRockyCanvas(outfitConfig = DEFAULT_OUTFIT) {
  const frameW = 32;
  const frameH = 32;
  const sheetW = frameW * 4;
  const sheetH = frameH * 4;

  const { canvas, ctx } = createPixelCanvas(sheetW, sheetH);

  const topDef = getTop(outfitConfig.top);
  const bottomDef = getBottom(outfitConfig.bottom);
  const footDef = getFootwear(outfitConfig.footwear);

  const P = ROCKY_BASE_PALETTE;
  const topP = topDef.palette;
  const botP = bottomDef.palette;
  const shoeP = footDef.palette;

  const drawPixel = (x, y, color) => {
    if (!color) return;
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
  };

  const drawRect = (x, y, w, h, color) => {
    if (!color) return;
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  };

  const drawFrame = (col, row, dir, step) => {
    const ox = col * frameW;
    const oy = row * frameH;
    const bob = step === 1 || step === 3 ? 1 : 0; // Walking bob

    // Leg vertical offsets for walking animation
    let legLY = oy + 20;
    let legRY = oy + 20;
    if (step === 1) {
      legLY += 1;
      legRY -= 1;
    } else if (step === 3) {
      legLY -= 1;
      legRY += 1;
    }

    // Arm swing offsets
    const armOffL = step === 1 ? -1 : step === 3 ? 1 : 0;
    const armOffR = step === 1 ? 1 : step === 3 ? -1 : 0;

    // =========================================================================
    // 1. DOWN FACING (FRONT)
    // =========================================================================
    if (dir === 'down') {
      // --- HAIR BACK & SIDES ---
      drawRect(ox + 10, oy + 1 + bob, 12, 10, P.hair);
      drawRect(ox + 9, oy + 3 + bob, 14, 7, P.hair);

      // --- FACE BASE ---
      drawRect(ox + 11, oy + 3 + bob, 10, 8, P.skin);
      drawRect(ox + 12, oy + 10 + bob, 8, 2, P.skin);

      // --- STRAIGHT BLACK HAIR BANGS ---
      drawRect(ox + 10, oy + 1 + bob, 12, 3, P.hairLight);
      drawRect(ox + 10, oy + 3 + bob, 2, 4, P.hair);
      drawRect(ox + 20, oy + 3 + bob, 2, 4, P.hair);
      drawRect(ox + 12, oy + 3 + bob, 7, 2, P.hairLight);

      // --- GLASSES & EYES ---
      // Left eye/lens
      drawRect(ox + 11, oy + 6 + bob, 4, 3, P.glassesFrame);
      drawRect(ox + 12, oy + 7 + bob, 2, 1, P.glassesLens);
      drawPixel(ox + 12, oy + 7 + bob, P.glassesGlint);
      drawPixel(ox + 13, oy + 7 + bob, P.eyes);

      // Bridge of glasses
      drawPixel(ox + 15, oy + 6 + bob, P.glassesFrame);

      // Right eye/lens
      drawRect(ox + 16, oy + 6 + bob, 4, 3, P.glassesFrame);
      drawRect(ox + 17, oy + 7 + bob, 2, 1, P.glassesLens);
      drawPixel(ox + 17, oy + 7 + bob, P.glassesGlint);
      drawPixel(ox + 18, oy + 7 + bob, P.eyes);

      // --- ATHLETIC NECK ---
      drawRect(ox + 13, oy + 11 + bob, 6, 2, P.skinShadow);

      // --- TORSO (TOP) ---
      if (topDef.style === 'kurta') {
        // Traditional Kurta extends down past waist to hips/upper legs (oy + 13..23)
        drawRect(ox + 9, oy + 13 + bob, 14, 10, topP.base);
        // Mandarin / Nehru Collar
        drawRect(ox + 12, oy + 12 + bob, 8, 2, topP.collar || topP.light);
        drawRect(ox + 13, oy + 12 + bob, 6, 1, topP.base);
        // Golden accent buttons and center placket
        drawRect(ox + 15, oy + 14 + bob, 2, 6, topP.collar || topP.shadow);
        drawPixel(ox + 15, oy + 15 + bob, topP.buttons || '#d4af37');
        drawPixel(ox + 15, oy + 17 + bob, topP.buttons || '#d4af37');
        drawPixel(ox + 15, oy + 19 + bob, topP.buttons || '#d4af37');
        // Side slits at bottom hem
        drawPixel(ox + 9, oy + 22 + bob, P.skinShadow);
        drawPixel(ox + 22, oy + 22 + bob, P.skinShadow);
        // Highlights & Shadows
        drawRect(ox + 10, oy + 14 + bob, 12, 1, topP.light);
        drawRect(ox + 9, oy + 21 + bob, 14, 2, topP.shadow);
      } else if (topDef.style === 'hoodie') {
        // Heavyweight Fleece Pullover Hoodie
        drawRect(ox + 9, oy + 13 + bob, 14, 8, topP.base);
        // Thick Hood rim around neck
        drawRect(ox + 11, oy + 12 + bob, 10, 2, topP.collar || topP.light);
        // Kangaroo pocket
        drawRect(ox + 11, oy + 18 + bob, 10, 3, topP.shadow);
        drawRect(ox + 12, oy + 18 + bob, 8, 2, topP.base);
        // White / light drawstrings
        if (topP.strings) {
          drawPixel(ox + 14, oy + 14 + bob, topP.strings);
          drawPixel(ox + 14, oy + 15 + bob, topP.strings);
          drawPixel(ox + 17, oy + 14 + bob, topP.strings);
          drawPixel(ox + 17, oy + 15 + bob, topP.strings);
        }
        drawRect(ox + 10, oy + 14 + bob, 12, 1, topP.light);
        drawRect(ox + 9, oy + 19 + bob, 14, 2, topP.shadow);
      } else if (topDef.style === 'formal_shirt') {
        // Crisp Tailored Button-Down Shirt
        drawRect(ox + 9, oy + 13 + bob, 14, 7, topP.base);
        // Formal collar
        drawRect(ox + 12, oy + 13 + bob, 8, 2, topP.collar || topP.shadow);
        drawRect(ox + 13, oy + 13 + bob, 6, 1, topP.light);
        // Center button placket with buttons
        drawRect(ox + 15, oy + 14 + bob, 2, 6, topP.shadow);
        if (topP.buttons) {
          drawPixel(ox + 15, oy + 15 + bob, topP.buttons);
          drawPixel(ox + 15, oy + 17 + bob, topP.buttons);
          drawPixel(ox + 15, oy + 19 + bob, topP.buttons);
        }
        // Belt line
        drawRect(ox + 9, oy + 19 + bob, 14, 1, P.belt);
        drawRect(ox + 15, oy + 19 + bob, 2, 1, P.buckle);
        drawRect(ox + 10, oy + 14 + bob, 12, 1, topP.light);
      } else {
        // Standard T-Shirt (Crewneck)
        drawRect(ox + 9, oy + 13 + bob, 14, 7, topP.base);
        drawRect(ox + 13, oy + 13 + bob, 6, 2, topP.collar || topP.shadow);
        drawRect(ox + 10, oy + 14 + bob, 12, 1, topP.light);
        drawRect(ox + 9, oy + 18 + bob, 14, 2, topP.shadow);
      }

      // --- ARMS (TOP) ---
      if (topDef.style === 'tshirt') {
        // Short sleeves: 3px sleeve + 4px exposed forearm
        drawRect(ox + 8, oy + 14 + bob + armOffL, 2, 3, topP.base);
        drawRect(ox + 8, oy + 17 + bob + armOffL, 2, 4, P.skin);
        drawRect(ox + 22, oy + 14 + bob + armOffR, 2, 3, topP.base);
        drawRect(ox + 22, oy + 17 + bob + armOffR, 2, 4, P.skin);
      } else if (topDef.style === 'kurta') {
        // 3/4 ethnic sleeves with trim + skin wrists
        drawRect(ox + 8, oy + 14 + bob + armOffL, 2, 5, topP.base);
        drawRect(ox + 8, oy + 18 + bob + armOffL, 2, 1, topP.cuff || topP.collar);
        drawRect(ox + 8, oy + 19 + bob + armOffL, 2, 2, P.skin);

        drawRect(ox + 22, oy + 14 + bob + armOffR, 2, 5, topP.base);
        drawRect(ox + 22, oy + 18 + bob + armOffR, 2, 1, topP.cuff || topP.collar);
        drawRect(ox + 22, oy + 19 + bob + armOffR, 2, 2, P.skin);
      } else if (topDef.style === 'hoodie') {
        // Full sleeves with ribbed cuffs
        drawRect(ox + 8, oy + 14 + bob + armOffL, 2, 6, topP.base);
        drawRect(ox + 8, oy + 19 + bob + armOffL, 2, 1, topP.cuff || topP.shadow);
        drawRect(ox + 8, oy + 20 + bob + armOffL, 2, 1, P.skin);

        drawRect(ox + 22, oy + 14 + bob + armOffR, 2, 6, topP.base);
        drawRect(ox + 22, oy + 19 + bob + armOffR, 2, 1, topP.cuff || topP.shadow);
        drawRect(ox + 22, oy + 20 + bob + armOffR, 2, 1, P.skin);
      } else {
        // Formal shirt full sleeves with white cuffs & watch on left wrist
        drawRect(ox + 8, oy + 14 + bob + armOffL, 2, 5, topP.base);
        drawRect(ox + 8, oy + 18 + bob + armOffL, 2, 1, P.watch);
        drawRect(ox + 8, oy + 19 + bob + armOffL, 2, 1, topP.cuff || '#ffffff');
        drawRect(ox + 8, oy + 20 + bob + armOffL, 2, 1, P.skin);

        drawRect(ox + 22, oy + 14 + bob + armOffR, 2, 5, topP.base);
        drawRect(ox + 22, oy + 19 + bob + armOffR, 2, 1, topP.cuff || '#ffffff');
        drawRect(ox + 22, oy + 20 + bob + armOffR, 2, 1, P.skin);
      }

      // --- BOTTOMS (LEGS) ---
      // Left leg
      drawRect(ox + 10, legLY, 5, 8, botP.base);
      if (botP.stripe) {
        drawPixel(ox + 10, legLY + 1, botP.stripe);
        drawPixel(ox + 10, legLY + 3, botP.stripe);
        drawPixel(ox + 10, legLY + 5, botP.stripe);
      }
      drawRect(ox + 10, legLY + 7, 5, 1, botP.shadow);

      // Right leg
      drawRect(ox + 17, legRY, 5, 8, botP.base);
      if (botP.stripe) {
        drawPixel(ox + 21, legRY + 1, botP.stripe);
        drawPixel(ox + 21, legRY + 3, botP.stripe);
        drawPixel(ox + 21, legRY + 5, botP.stripe);
      }
      drawRect(ox + 17, legRY + 7, 5, 1, botP.shadow);

      // If kurta, overlay lower hem over top of legs
      if (topDef.style === 'kurta') {
        drawRect(ox + 9, oy + 20 + bob, 14, 2, topP.base);
        drawRect(ox + 9, oy + 22 + bob, 14, 1, topP.shadow);
      }

      // --- FOOTWEAR ---
      // Left shoe
      drawRect(ox + 10, legLY + 8, 5, 2, shoeP.main);
      if (shoeP.accent) {
        drawPixel(ox + 12, legLY + 8, shoeP.accent);
      }
      drawRect(ox + 9, legLY + 10, 6, 1, shoeP.sole);

      // Right shoe
      drawRect(ox + 17, legRY + 8, 5, 2, shoeP.main);
      if (shoeP.accent) {
        drawPixel(ox + 19, legRY + 8, shoeP.accent);
      }
      drawRect(ox + 17, legRY + 10, 6, 1, shoeP.sole);

    // =========================================================================
    // 2. UP FACING (BACK)
    // =========================================================================
    } else if (dir === 'up') {
      // --- HAIR BACK ---
      drawRect(ox + 10, oy + 1 + bob, 12, 10, P.hair);
      drawRect(ox + 9, oy + 3 + bob, 14, 7, P.hairDark);
      drawRect(ox + 11, oy + 2 + bob, 10, 3, P.hairLight);
      drawRect(ox + 12, oy + 10 + bob, 8, 2, P.hair);
      drawRect(ox + 13, oy + 11 + bob, 6, 2, P.skinShadow);

      // --- TORSO BACK ---
      if (topDef.style === 'kurta') {
        drawRect(ox + 9, oy + 13 + bob, 14, 10, topP.base);
        drawRect(ox + 12, oy + 12 + bob, 8, 2, topP.collar || topP.shadow);
        drawRect(ox + 10, oy + 14 + bob, 12, 1, topP.light);
        drawRect(ox + 9, oy + 21 + bob, 14, 2, topP.shadow);
      } else if (topDef.style === 'hoodie') {
        drawRect(ox + 9, oy + 13 + bob, 14, 8, topP.base);
        // Hood gathered at back of neck
        drawRect(ox + 11, oy + 12 + bob, 10, 4, topP.collar || topP.shadow);
        drawRect(ox + 12, oy + 13 + bob, 8, 2, topP.base);
        drawRect(ox + 10, oy + 15 + bob, 12, 1, topP.light);
        drawRect(ox + 9, oy + 19 + bob, 14, 2, topP.shadow);
      } else {
        drawRect(ox + 9, oy + 13 + bob, 14, 7, topP.base);
        drawRect(ox + 12, oy + 13 + bob, 8, 1, topP.collar || topP.shadow);
        drawRect(ox + 10, oy + 14 + bob, 12, 1, topP.light);
        drawRect(ox + 9, oy + 18 + bob, 14, 2, topP.shadow);
      }

      // --- ARMS BACK ---
      if (topDef.style === 'tshirt') {
        drawRect(ox + 8, oy + 14 + bob + armOffL, 2, 3, topP.base);
        drawRect(ox + 8, oy + 17 + bob + armOffL, 2, 4, P.skin);
        drawRect(ox + 22, oy + 14 + bob + armOffR, 2, 3, topP.base);
        drawRect(ox + 22, oy + 17 + bob + armOffR, 2, 4, P.skin);
      } else {
        drawRect(ox + 8, oy + 14 + bob + armOffL, 2, 6, topP.base);
        drawRect(ox + 8, oy + 20 + bob + armOffL, 2, 1, P.skin);
        drawRect(ox + 22, oy + 14 + bob + armOffR, 2, 6, topP.base);
        drawRect(ox + 22, oy + 20 + bob + armOffR, 2, 1, P.skin);
      }

      // --- BOTTOMS BACK ---
      drawRect(ox + 10, legLY, 5, 8, botP.base);
      if (botP.stripe) {
        drawPixel(ox + 10, legLY + 1, botP.stripe);
        drawPixel(ox + 10, legLY + 3, botP.stripe);
        drawPixel(ox + 10, legLY + 5, botP.stripe);
      }
      drawRect(ox + 10, legLY + 7, 5, 1, botP.shadow);

      drawRect(ox + 17, legRY, 5, 8, botP.base);
      if (botP.stripe) {
        drawPixel(ox + 21, legRY + 1, botP.stripe);
        drawPixel(ox + 21, legRY + 3, botP.stripe);
        drawPixel(ox + 21, legRY + 5, botP.stripe);
      }
      drawRect(ox + 17, legRY + 7, 5, 1, botP.shadow);

      if (topDef.style === 'kurta') {
        drawRect(ox + 9, oy + 20 + bob, 14, 2, topP.base);
        drawRect(ox + 9, oy + 22 + bob, 14, 1, topP.shadow);
      }

      // --- FOOTWEAR BACK ---
      drawRect(ox + 10, legLY + 8, 5, 2, shoeP.main);
      drawRect(ox + 10, legLY + 10, 5, 1, shoeP.sole);
      drawRect(ox + 17, legRY + 8, 5, 2, shoeP.main);
      drawRect(ox + 17, legRY + 10, 5, 1, shoeP.sole);

    // =========================================================================
    // 3. LEFT PROFILE
    // =========================================================================
    } else if (dir === 'left') {
      // --- HAIR PROFILE ---
      drawRect(ox + 12, oy + 1 + bob, 9, 10, P.hair);
      drawRect(ox + 17, oy + 3 + bob, 4, 7, P.hairDark);
      drawRect(ox + 13, oy + 1 + bob, 6, 3, P.hairLight);

      // --- FACE PROFILE ---
      drawRect(ox + 10, oy + 3 + bob, 7, 8, P.skin);
      drawRect(ox + 9, oy + 6 + bob, 2, 3, P.skin); // Nose

      // --- GLASSES PROFILE ---
      drawRect(ox + 9, oy + 6 + bob, 4, 3, P.glassesFrame);
      drawPixel(ox + 10, oy + 7 + bob, P.glassesLens);
      drawPixel(ox + 10, oy + 6 + bob, P.glassesGlint);
      drawRect(ox + 12, oy + 6 + bob, 4, 1, P.glassesFrame); // Temple arm

      // --- TORSO PROFILE ---
      if (topDef.style === 'kurta') {
        drawRect(ox + 11, oy + 13 + bob, 10, 9, topP.base);
        drawRect(ox + 10, oy + 13 + bob, 3, 2, topP.collar || topP.shadow);
        drawRect(ox + 11, oy + 20 + bob, 10, 2, topP.shadow);
      } else if (topDef.style === 'hoodie') {
        drawRect(ox + 11, oy + 13 + bob, 11, 8, topP.base);
        drawRect(ox + 16, oy + 12 + bob, 4, 3, topP.collar || topP.shadow);
        drawRect(ox + 9, oy + 18 + bob, 3, 2, topP.shadow); // Kangaroo pocket side profile
      } else {
        drawRect(ox + 11, oy + 13 + bob, 10, 7, topP.base);
        drawRect(ox + 10, oy + 13 + bob, 3, 2, topP.collar || topP.shadow);
      }

      // --- ARM LEFT PROFILE ---
      const armAngle = step === 1 ? -2 : step === 3 ? 2 : 0;
      if (topDef.style === 'tshirt') {
        drawRect(ox + 13 + armAngle, oy + 14 + bob, 3, 3, topP.base);
        drawRect(ox + 13 + armAngle, oy + 17 + bob, 2, 4, P.skin);
      } else {
        drawRect(ox + 13 + armAngle, oy + 14 + bob, 3, 6, topP.base);
        drawRect(ox + 13 + armAngle, oy + 20 + bob, 2, 1, P.skin);
      }

      // --- LEGS STRIDE PROFILE ---
      const strideFwd = step === 1 ? -2 : step === 3 ? 2 : 0;
      const strideBwd = step === 1 ? 2 : step === 3 ? -2 : 0;

      // Fore leg
      drawRect(ox + 13 + strideFwd, oy + 20, 5, 8, botP.base);
      if (botP.stripe) {
        drawPixel(ox + 15 + strideFwd, oy + 22, botP.stripe);
        drawPixel(ox + 15 + strideFwd, oy + 25, botP.stripe);
      }
      drawRect(ox + 12 + strideFwd, oy + 28, 6, 2, shoeP.main);
      drawRect(ox + 11 + strideFwd, oy + 30, 7, 1, shoeP.sole);

      // Back leg (in shadow)
      drawRect(ox + 15 + strideBwd, oy + 20, 4, 7, botP.shadow);
      drawRect(ox + 15 + strideBwd, oy + 27, 4, 2, shoeP.main);
      drawRect(ox + 14 + strideBwd, oy + 29, 5, 1, shoeP.sole);

    // =========================================================================
    // 4. RIGHT PROFILE
    // =========================================================================
    } else if (dir === 'right') {
      // --- HAIR PROFILE ---
      drawRect(ox + 11, oy + 1 + bob, 9, 10, P.hair);
      drawRect(ox + 11, oy + 3 + bob, 4, 7, P.hairDark);
      drawRect(ox + 13, oy + 1 + bob, 6, 3, P.hairLight);

      // --- FACE PROFILE ---
      drawRect(ox + 15, oy + 3 + bob, 7, 8, P.skin);
      drawRect(ox + 21, oy + 6 + bob, 2, 3, P.skin); // Nose

      // --- GLASSES PROFILE ---
      drawRect(ox + 19, oy + 6 + bob, 4, 3, P.glassesFrame);
      drawPixel(ox + 21, oy + 7 + bob, P.glassesLens);
      drawPixel(ox + 21, oy + 6 + bob, P.glassesGlint);
      drawRect(ox + 16, oy + 6 + bob, 4, 1, P.glassesFrame); // Temple arm

      // --- TORSO PROFILE ---
      if (topDef.style === 'kurta') {
        drawRect(ox + 11, oy + 13 + bob, 10, 9, topP.base);
        drawRect(ox + 19, oy + 13 + bob, 3, 2, topP.collar || topP.shadow);
        drawRect(ox + 11, oy + 20 + bob, 10, 2, topP.shadow);
      } else if (topDef.style === 'hoodie') {
        drawRect(ox + 10, oy + 13 + bob, 11, 8, topP.base);
        drawRect(ox + 12, oy + 12 + bob, 4, 3, topP.collar || topP.shadow);
        drawRect(ox + 20, oy + 18 + bob, 3, 2, topP.shadow);
      } else {
        drawRect(ox + 11, oy + 13 + bob, 10, 7, topP.base);
        drawRect(ox + 19, oy + 13 + bob, 3, 2, topP.collar || topP.shadow);
      }

      // --- ARM RIGHT PROFILE ---
      const armAngle = step === 1 ? 2 : step === 3 ? -2 : 0;
      if (topDef.style === 'tshirt') {
        drawRect(ox + 16 + armAngle, oy + 14 + bob, 3, 3, topP.base);
        drawRect(ox + 17 + armAngle, oy + 17 + bob, 2, 4, P.skin);
      } else {
        drawRect(ox + 16 + armAngle, oy + 14 + bob, 3, 6, topP.base);
        drawRect(ox + 17 + armAngle, oy + 20 + bob, 2, 1, P.skin);
      }

      // --- LEGS STRIDE PROFILE ---
      const strideFwd = step === 1 ? 2 : step === 3 ? -2 : 0;
      const strideBwd = step === 1 ? -2 : step === 3 ? 2 : 0;

      // Fore leg
      drawRect(ox + 14 + strideFwd, oy + 20, 5, 8, botP.base);
      if (botP.stripe) {
        drawPixel(ox + 16 + strideFwd, oy + 22, botP.stripe);
        drawPixel(ox + 16 + strideFwd, oy + 25, botP.stripe);
      }
      drawRect(ox + 14 + strideFwd, oy + 28, 6, 2, shoeP.main);
      drawRect(ox + 14 + strideFwd, oy + 30, 7, 1, shoeP.sole);

      // Back leg (in shadow)
      drawRect(ox + 13 + strideBwd, oy + 20, 4, 7, botP.shadow);
      drawRect(ox + 13 + strideBwd, oy + 27, 4, 2, shoeP.main);
      drawRect(ox + 13 + strideBwd, oy + 29, 5, 1, shoeP.sole);
    }
  };

  for (let step = 0; step < 4; step++) {
    drawFrame(step, 0, 'down', step);
    drawFrame(step, 1, 'left', step);
    drawFrame(step, 2, 'right', step);
    drawFrame(step, 3, 'up', step);
  }

  return { canvas, ctx };
}

/**
 * Registers or updates Rocky's Phaser sprite sheet texture dynamically.
 * @param {Phaser.Scene} scene
 * @param {object} outfitConfig
 * @param {string} [textureKey='rocky']
 */
export function generateCustomRockySpriteSheet(scene, outfitConfig = DEFAULT_OUTFIT, textureKey = 'rocky') {
  if (!scene || !scene.textures) return null;

  const { canvas } = generateCustomRockyCanvas(outfitConfig);

  if (scene.textures.exists(textureKey)) {
    const existing = scene.textures.get(textureKey);
    const source = existing && existing.source && existing.source[0];
    if (source && source.image) {
      const ctx = typeof source.image.getContext === 'function' ? source.image.getContext('2d') : null;
      if (ctx) {
        ctx.clearRect(0, 0, source.width || canvas.width, source.height || canvas.height);
        ctx.drawImage(canvas, 0, 0);
        try {
          if (typeof source.update === 'function') {
            source.update();
          }
        } catch {}
        return textureKey;
      }
    }
    // Fallback if not an updateable 2D canvas texture
    scene.textures.remove(textureKey);
  }

  scene.textures.addSpriteSheet(textureKey, canvas, {
    frameWidth: 32,
    frameHeight: 32,
  });

  return textureKey;
}

/**
 * Renders Rocky directly onto a UI preview canvas at crisp pixel scale.
 * @param {HTMLCanvasElement} targetCanvas
 * @param {object} outfitConfig
 * @param {'down'|'left'|'right'|'up'} [direction='down']
 * @param {number} [scale=4]
 */
export function renderRockyPreviewCanvas(targetCanvas, outfitConfig = DEFAULT_OUTFIT, direction = 'down', scale = 4) {
  if (!targetCanvas) return;
  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;

  ctx.imageSmoothingEnabled = false;

  const { canvas: fullSheet } = generateCustomRockyCanvas(outfitConfig);

  let row = 0;
  if (direction === 'left') row = 1;
  else if (direction === 'right') row = 2;
  else if (direction === 'up') row = 3;

  const srcX = 0; // Idle frame (col 0)
  const srcY = row * 32;
  const srcW = 32;
  const srcH = 32;

  const destW = srcW * scale;
  const destH = srcH * scale;
  const destX = Math.round((targetCanvas.width - destW) / 2);
  const destY = Math.round((targetCanvas.height - destH) / 2);

  ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  ctx.drawImage(fullSheet, srcX, srcY, srcW, srcH, destX, destY, destW, destH);
}
