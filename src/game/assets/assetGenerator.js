/**
 * assetGenerator.js
 * Generates genuine 2D pixel-art textures and sprite sheets procedurally
 * using HTML5 Canvas contexts. This guarantees zero external network
 * dependencies, razor-sharp pixel rendering, and full asset availability.
 */

/**
 * Creates an offscreen canvas with pixel-art rendering defaults.
 */
function createPixelCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

/**
 * Generates Anya's NPC pixel-art sprite sheet (4 directions x 4 frames).
 * - Fair skin
 * - Round face
 * - Thin, silky black hair reaching almost her waist
 * - Brown elbow-length shirt
 * - Beige baggy trousers
 * - Approx 5'6" proportions (26-27px visual height)
 * Dimensions: 128x128 total (4 cols x 4 rows of 32x32 frames)
 *
 * Rows:
 *   0: Down  (frames 0..3)
 *   1: Left  (frames 4..7)
 *   2: Right (frames 8..11)
 *   3: Up    (frames 12..15)
 */
export function generateAnyaSpriteSheet(scene) {
  const frameW = 32;
  const frameH = 32;
  const sheetW = frameW * 4;
  const sheetH = frameH * 4;

  const { canvas, ctx } = createPixelCanvas(sheetW, sheetH);

  // Anya Palette: Fair skin, round face, silky black waist-length hair, brown shirt, beige baggy trousers
  const C = {
    skin: '#fce1cd',
    skinShadow: '#ebc2a9',
    skinLight: '#fff2e6',
    blush: '#f7a8a8',
    hair: '#18181b',
    hairLight: '#30323c',
    hairDark: '#0e0e11',
    shirt: '#7a4d2e',
    shirtLight: '#96613c',
    shirtShadow: '#5c371d',
    collar: '#663e23',
    trousers: '#d4c5a6',
    trousersLight: '#e6d8bc',
    trousersShadow: '#b3a280',
    shoes: '#422d1b',
    shoesSole: '#24180d',
    eyes: '#241a15',
  };

  const drawPixel = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  };

  const drawRect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  const drawFrame = (col, row, dir, step) => {
    const ox = col * frameW;
    const oy = row * frameH;
    const bob = (step === 1 || step === 3) ? 1 : 0; // Natural step bob

    if (dir === 'down') {
      // --- DOWN FACING ---
      // Long silky black hair back (flows down past shoulders to waist: oy + 4..24)
      drawRect(ox + 9, oy + 4 + bob, 14, 18, C.hair);
      drawRect(ox + 8, oy + 8 + bob, 16, 15, C.hairDark);

      // Round Face Base (soft curved cheeks)
      drawRect(ox + 11, oy + 6 + bob, 10, 8, C.skin);
      drawRect(ox + 12, oy + 13 + bob, 8, 2, C.skin); // gentle rounded chin
      // Soft blush
      drawPixel(ox + 11, oy + 11 + bob, C.blush);
      drawPixel(ox + 20, oy + 11 + bob, C.blush);
      // Expressive dark eyes
      drawRect(ox + 12, oy + 9 + bob, 2, 2, C.eyes);
      drawRect(ox + 18, oy + 9 + bob, 2, 2, C.eyes);
      drawPixel(ox + 12, oy + 9 + bob, '#ffffff');
      drawPixel(ox + 18, oy + 9 + bob, '#ffffff');

      // Silky black hair bangs & front waist strands
      drawRect(ox + 10, oy + 4 + bob, 12, 3, C.hairLight);
      drawRect(ox + 10, oy + 6 + bob, 2, 16, C.hair); // left long silky strand to waist
      drawRect(ox + 20, oy + 6 + bob, 2, 16, C.hair); // right long silky strand to waist
      drawRect(ox + 13, oy + 6 + bob, 6, 2, C.hairLight);

      // Torso: Brown Elbow-Length Shirt (5'6" proportions: narrower 11px shoulders)
      drawRect(ox + 11, oy + 15 + bob, 10, 6, C.shirt);
      drawRect(ox + 13, oy + 15 + bob, 6, 2, C.collar);
      drawRect(ox + 12, oy + 16 + bob, 8, 1, C.shirtLight);
      drawRect(ox + 10, oy + 16 + bob, 1, 4, C.shirtShadow);
      drawRect(ox + 21, oy + 16 + bob, 1, 4, C.shirtShadow);

      // Elbow-length sleeves & forearms
      const armOffL = step === 1 ? -1 : (step === 3 ? 1 : 0);
      const armOffR = step === 1 ? 1 : (step === 3 ? -1 : 0);
      // Left arm (brown shirt to elbow, then fair skin forearm)
      drawRect(ox + 9, oy + 15 + bob + armOffL, 2, 3, C.shirt); // elbow length
      drawRect(ox + 9, oy + 18 + bob + armOffL, 2, 3, C.skin);  // fair forearm & hand
      // Right arm
      drawRect(ox + 21, oy + 15 + bob + armOffR, 2, 3, C.shirt);
      drawRect(ox + 21, oy + 18 + bob + armOffR, 2, 3, C.skin);

      // Beige Baggy Trousers (Relaxed wide-leg fit)
      let legLY = oy + 21;
      let legRY = oy + 21;
      if (step === 1) { legLY += 1; legRY -= 1; }
      else if (step === 3) { legLY -= 1; legRY += 1; }

      // Left baggy pant leg
      drawRect(ox + 10, legLY, 5, 7, C.trousers);
      drawRect(ox + 10, legLY + 1, 1, 5, C.trousersShadow);
      drawRect(ox + 11, legLY, 3, 1, C.trousersLight);

      // Right baggy pant leg
      drawRect(ox + 17, legRY, 5, 7, C.trousers);
      drawRect(ox + 21, legRY + 1, 1, 5, C.trousersShadow);
      drawRect(ox + 18, legRY, 3, 1, C.trousersLight);

      // Casual shoes
      drawRect(ox + 10, legLY + 7, 5, 2, C.shoes);
      drawRect(ox + 10, legLY + 9, 5, 1, C.shoesSole);

      drawRect(ox + 17, legRY + 7, 5, 2, C.shoes);
      drawRect(ox + 17, legRY + 9, 5, 1, C.shoesSole);

    } else if (dir === 'up') {
      // --- UP FACING (BACK) ---
      // Long silky black hair covering head, back, down almost to waist
      drawRect(ox + 10, oy + 4 + bob, 12, 10, C.hair);
      drawRect(ox + 9, oy + 6 + bob, 14, 16, C.hairDark);
      drawRect(ox + 11, oy + 5 + bob, 10, 4, C.hairLight);
      // Long waist-length silky flow down back
      drawRect(ox + 10, oy + 13 + bob, 12, 10, C.hair);
      drawRect(ox + 11, oy + 22 + bob, 10, 2, C.hairDark);

      // Brown shirt visible at shoulders
      drawRect(ox + 9, oy + 15 + bob, 2, 4, C.shirt);
      drawRect(ox + 21, oy + 15 + bob, 2, 4, C.shirt);

      // Elbow-length sleeves & forearms back
      const armOffL = step === 1 ? -1 : (step === 3 ? 1 : 0);
      const armOffR = step === 1 ? 1 : (step === 3 ? -1 : 0);
      drawRect(ox + 9, oy + 15 + bob + armOffL, 2, 3, C.shirt);
      drawRect(ox + 9, oy + 18 + bob + armOffL, 2, 3, C.skin);
      drawRect(ox + 21, oy + 15 + bob + armOffR, 2, 3, C.shirt);
      drawRect(ox + 21, oy + 18 + bob + armOffR, 2, 3, C.skin);

      // Beige Baggy Trousers
      let legLY = oy + 21;
      let legRY = oy + 21;
      if (step === 1) { legLY += 1; legRY -= 1; }
      else if (step === 3) { legLY -= 1; legRY += 1; }

      drawRect(ox + 10, legLY, 5, 7, C.trousers);
      drawRect(ox + 17, legRY, 5, 7, C.trousers);

      drawRect(ox + 10, legLY + 7, 5, 2, C.shoes);
      drawRect(ox + 10, legLY + 9, 5, 1, C.shoesSole);
      drawRect(ox + 17, legRY + 7, 5, 2, C.shoes);
      drawRect(ox + 17, legRY + 9, 5, 1, C.shoesSole);

    } else if (dir === 'left') {
      // --- LEFT PROFILE ---
      // Long silky hair back flowing to waist
      drawRect(ox + 13, oy + 4 + bob, 8, 19, C.hair);
      drawRect(ox + 16, oy + 7 + bob, 5, 16, C.hairDark);
      drawRect(ox + 14, oy + 4 + bob, 5, 4, C.hairLight);

      // Round Face profile
      drawRect(ox + 10, oy + 6 + bob, 7, 8, C.skin);
      drawRect(ox + 9, oy + 8 + bob, 2, 3, C.skin);
      drawPixel(ox + 11, oy + 11 + bob, C.blush);
      drawRect(ox + 11, oy + 8 + bob, 2, 2, C.eyes);
      drawPixel(ox + 11, oy + 8 + bob, '#ffffff');

      // Bangs
      drawRect(ox + 10, oy + 5 + bob, 4, 3, C.hairLight);

      // Brown shirt torso
      drawRect(ox + 11, oy + 15 + bob, 9, 6, C.shirt);
      drawRect(ox + 10, oy + 15 + bob, 3, 2, C.collar);

      // Arm Left in stride (elbow-length shirt sleeve + fair skin forearm)
      const armAngle = step === 1 ? -2 : (step === 3 ? 2 : 0);
      drawRect(ox + 13 + armAngle, oy + 15 + bob, 3, 3, C.shirt);
      drawRect(ox + 13 + armAngle, oy + 18 + bob, 2, 3, C.skin);

      // Beige Baggy Trousers in stride
      const strideFwd = step === 1 ? -2 : (step === 3 ? 2 : 0);
      const strideBwd = step === 1 ? 2 : (step === 3 ? -2 : 0);

      drawRect(ox + 12 + strideFwd, oy + 21, 5, 7, C.trousers);
      drawRect(ox + 11 + strideFwd, oy + 27, 6, 2, C.shoes);
      drawRect(ox + 11 + strideFwd, oy + 29, 6, 1, C.shoesSole);

      drawRect(ox + 15 + strideBwd, oy + 21, 4, 6, C.trousersShadow);
      drawRect(ox + 15 + strideBwd, oy + 26, 4, 2, C.shoes);
      drawRect(ox + 14 + strideBwd, oy + 28, 5, 1, C.shoesSole);

    } else if (dir === 'right') {
      // --- RIGHT PROFILE (Mirrored) ---
      drawRect(ox + 11, oy + 4 + bob, 8, 19, C.hair);
      drawRect(ox + 11, oy + 7 + bob, 5, 16, C.hairDark);
      drawRect(ox + 13, oy + 4 + bob, 5, 4, C.hairLight);

      // Round Face profile
      drawRect(ox + 15, oy + 6 + bob, 7, 8, C.skin);
      drawRect(ox + 21, oy + 8 + bob, 2, 3, C.skin);
      drawPixel(ox + 20, oy + 11 + bob, C.blush);
      drawRect(ox + 19, oy + 8 + bob, 2, 2, C.eyes);
      drawPixel(ox + 19, oy + 8 + bob, '#ffffff');

      // Bangs
      drawRect(ox + 18, oy + 5 + bob, 4, 3, C.hairLight);

      // Brown shirt torso
      drawRect(ox + 12, oy + 15 + bob, 9, 6, C.shirt);
      drawRect(ox + 19, oy + 15 + bob, 3, 2, C.collar);

      // Arm Right in stride
      const armAngle = step === 1 ? 2 : (step === 3 ? -2 : 0);
      drawRect(ox + 16 + armAngle, oy + 15 + bob, 3, 3, C.shirt);
      drawRect(ox + 17 + armAngle, oy + 18 + bob, 2, 3, C.skin);

      // Beige Baggy Trousers in stride
      const strideFwd = step === 1 ? 2 : (step === 3 ? -2 : 0);
      const strideBwd = step === 1 ? -2 : (step === 3 ? 2 : 0);

      drawRect(ox + 15 + strideFwd, oy + 21, 5, 7, C.trousers);
      drawRect(ox + 15 + strideFwd, oy + 27, 6, 2, C.shoes);
      drawRect(ox + 15 + strideFwd, oy + 29, 6, 1, C.shoesSole);

      drawRect(ox + 13 + strideBwd, oy + 21, 4, 6, C.trousersShadow);
      drawRect(ox + 13 + strideBwd, oy + 26, 4, 2, C.shoes);
      drawRect(ox + 13 + strideBwd, oy + 28, 5, 1, C.shoesSole);
    }
  };

  for (let step = 0; step < 4; step++) {
    drawFrame(step, 0, 'down', step);
    drawFrame(step, 1, 'left', step);
    drawFrame(step, 2, 'right', step);
    drawFrame(step, 3, 'up', step);
  }

  // Register Anya's texture in Phaser
  if (scene.textures.exists('anya')) {
    scene.textures.remove('anya');
  }
  scene.textures.addSpriteSheet('anya', canvas, {
    frameWidth: 32,
    frameHeight: 32,
  });

  // Also alias to 'player_anya' for backwards compatibility if needed
  if (scene.textures.exists('player_anya')) {
    scene.textures.remove('player_anya');
  }
  scene.textures.addSpriteSheet('player_anya', canvas, {
    frameWidth: 32,
    frameHeight: 32,
  });
}

// Backwards-compatible alias for any legacy loader references
export const generatePlayerSpriteSheet = generateAnyaSpriteSheet;

/**
 * Generates all modular environment pixel-art tiles and props.
 */
export function generateEnvironmentAssets(scene) {
  const addTexture = (key, w, h, drawFn) => {
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }
    const { canvas, ctx } = createPixelCanvas(w, h);
    drawFn(ctx, w, h);
    scene.textures.addCanvas(key, canvas);
  };

  // 1. Grass Tile (32x32)
  addTexture('tile_grass', 32, 32, (ctx) => {
    ctx.fillStyle = '#4c8a24';
    ctx.fillRect(0, 0, 32, 32);

    // Subtle grass blade clusters
    ctx.fillStyle = '#5c9f2d';
    const blades = [
      [4, 6], [12, 18], [24, 8], [18, 26], [7, 24], [28, 20]
    ];
    blades.forEach(([bx, by]) => {
      ctx.fillRect(bx, by, 1, 3);
      ctx.fillRect(bx + 1, by + 1, 1, 2);
    });

    ctx.fillStyle = '#3a6c1a';
    const shadows = [
      [5, 9], [13, 21], [25, 11], [19, 29]
    ];
    shadows.forEach(([sx, sy]) => {
      ctx.fillRect(sx, sy, 2, 1);
    });

    // Occasional tiny yellow & white wildflowers
    ctx.fillStyle = '#fce477';
    ctx.fillRect(15, 12, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(22, 24, 2, 2);
  });

  // 2. Cobblestone / Flagstone Path (32x32)
  addTexture('tile_path', 32, 32, (ctx) => {
    ctx.fillStyle = '#c5b69c';
    ctx.fillRect(0, 0, 32, 32);

    // Stone borders & mortar
    ctx.fillStyle = '#9b8a73';
    ctx.fillRect(0, 0, 32, 1);
    ctx.fillRect(0, 15, 32, 1);
    ctx.fillRect(0, 31, 32, 1);
    ctx.fillRect(15, 0, 1, 15);
    ctx.fillRect(8, 16, 1, 15);
    ctx.fillRect(23, 16, 1, 15);

    // Stone highlights
    ctx.fillStyle = '#ded3be';
    ctx.fillRect(1, 1, 13, 2);
    ctx.fillRect(16, 1, 14, 2);
    ctx.fillRect(1, 17, 6, 2);
    ctx.fillRect(9, 17, 13, 2);
    ctx.fillRect(24, 17, 6, 2);
  });

  // 3. Wooden Parquet Floor (Classrooms) (32x32)
  addTexture('tile_wood', 32, 32, (ctx) => {
    ctx.fillStyle = '#a37145';
    ctx.fillRect(0, 0, 32, 32);

    // Plank seams
    ctx.fillStyle = '#6f4826';
    ctx.fillRect(0, 8, 32, 1);
    ctx.fillRect(0, 16, 32, 1);
    ctx.fillRect(0, 24, 32, 1);
    ctx.fillRect(16, 0, 1, 8);
    ctx.fillRect(8, 8, 1, 8);
    ctx.fillRect(24, 16, 1, 8);
    ctx.fillRect(12, 24, 1, 8);

    // Woodgrain highlights
    ctx.fillStyle = '#b98555';
    ctx.fillRect(1, 1, 14, 1);
    ctx.fillRect(9, 9, 21, 1);
    ctx.fillRect(1, 17, 21, 1);
    ctx.fillRect(13, 25, 17, 1);
  });

  // 4. Polished Corridor Floor Tile (32x32)
  addTexture('tile_corridor', 32, 32, (ctx) => {
    ctx.fillStyle = '#d3c9ba';
    ctx.fillRect(0, 0, 32, 32);

    ctx.fillStyle = '#baa996';
    ctx.strokeRect(0.5, 0.5, 31, 31);

    ctx.fillStyle = '#e5ddd0';
    ctx.fillRect(2, 2, 28, 2);
    ctx.fillRect(2, 2, 2, 28);
  });

  // 5. Exterior College Brick Wall (32x32)
  addTexture('tile_wall_exterior', 32, 32, (ctx) => {
    ctx.fillStyle = '#8f3b2d';
    ctx.fillRect(0, 0, 32, 32);

    // Mortar lines
    ctx.fillStyle = '#5c2219';
    for (let y = 0; y < 32; y += 8) {
      ctx.fillRect(0, y, 32, 1);
    }
    ctx.fillRect(16, 0, 1, 8);
    ctx.fillRect(8, 8, 1, 8);
    ctx.fillRect(24, 8, 1, 8);
    ctx.fillRect(16, 16, 1, 8);
    ctx.fillRect(8, 24, 1, 8);
    ctx.fillRect(24, 24, 1, 8);

    // Top coping trim
    ctx.fillStyle = '#b64d3c';
    ctx.fillRect(1, 1, 14, 1);
    ctx.fillRect(17, 1, 14, 1);
  });

  // 6. Wall Top / Roof Coping Stone (32x32)
  addTexture('tile_wall_top', 32, 32, (ctx) => {
    ctx.fillStyle = '#49221b';
    ctx.fillRect(0, 0, 32, 32);

    ctx.fillStyle = '#6e352b';
    ctx.fillRect(0, 0, 32, 4);

    ctx.fillStyle = '#2f140f';
    ctx.fillRect(0, 28, 32, 4);
  });

  // 7. Interior Classroom / Corridor Wall (32x32)
  addTexture('tile_wall_interior', 32, 32, (ctx) => {
    // Upper cream painted wall
    ctx.fillStyle = '#ded5be';
    ctx.fillRect(0, 0, 32, 20);

    // Wooden wainscoting panel base
    ctx.fillStyle = '#805432';
    ctx.fillRect(0, 20, 32, 12);

    // Baseboard trim
    ctx.fillStyle = '#59381e';
    ctx.fillRect(0, 20, 32, 2);
    ctx.fillRect(0, 30, 32, 2);

    ctx.fillStyle = '#9b6a42';
    ctx.fillRect(0, 22, 32, 1);
  });

  // 8. Large Cozy Oak Tree (64x80)
  addTexture('prop_tree', 64, 80, (ctx) => {
    // Trunk shadow on ground
    ctx.fillStyle = 'rgba(20, 30, 15, 0.4)';
    ctx.beginPath();
    ctx.ellipse(32, 74, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trunk
    ctx.fillStyle = '#54361e';
    ctx.fillRect(27, 44, 10, 32);
    ctx.fillStyle = '#3e2613';
    ctx.fillRect(27, 44, 2, 32);
    ctx.fillRect(35, 44, 2, 32);

    // Roots
    ctx.fillStyle = '#54361e';
    ctx.fillRect(24, 72, 4, 4);
    ctx.fillRect(36, 72, 4, 4);

    // Foliage Canopy Layers
    const drawLeafCluster = (cx, cy, r, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    };

    // Dark Shadow Foliage
    drawLeafCluster(32, 32, 28, '#264a13');
    drawLeafCluster(20, 34, 18, '#264a13');
    drawLeafCluster(44, 34, 18, '#264a13');

    // Main Midtone Foliage
    drawLeafCluster(32, 28, 25, '#3e7520');
    drawLeafCluster(22, 26, 17, '#3e7520');
    drawLeafCluster(42, 26, 17, '#3e7520');
    drawLeafCluster(32, 18, 18, '#3e7520');

    // Bright Sunlight Highlights
    drawLeafCluster(30, 22, 18, '#599c2d');
    drawLeafCluster(20, 22, 12, '#599c2d');
    drawLeafCluster(40, 20, 13, '#599c2d');
    drawLeafCluster(30, 14, 12, '#7abf43');
    drawLeafCluster(24, 14, 8, '#92d45c');
  });

  // 9. Cozy Wooden Campus Bench (48x32)
  addTexture('prop_bench', 48, 32, (ctx) => {
    // Shadow
    ctx.fillStyle = 'rgba(20, 20, 20, 0.35)';
    ctx.fillRect(4, 26, 40, 4);

    // Iron dark legs
    ctx.fillStyle = '#222226';
    ctx.fillRect(6, 16, 3, 12);
    ctx.fillRect(39, 16, 3, 12);

    // Wooden Slats (Backrest)
    ctx.fillStyle = '#9e6231';
    ctx.fillRect(4, 8, 40, 4);
    ctx.fillRect(4, 13, 40, 4);
    ctx.fillStyle = '#bd7a42';
    ctx.fillRect(4, 8, 40, 1);
    ctx.fillRect(4, 13, 40, 1);

    // Wooden Seat
    ctx.fillStyle = '#78461f';
    ctx.fillRect(2, 18, 44, 6);
    ctx.fillStyle = '#b36f36';
    ctx.fillRect(2, 18, 44, 2);
  });

  // 10. Stone Courtyard Fountain (64x64)
  addTexture('prop_fountain', 64, 64, (ctx) => {
    // Outer stone rim
    ctx.fillStyle = '#828791';
    ctx.beginPath();
    ctx.ellipse(32, 36, 30, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner rim shadow
    ctx.fillStyle = '#595e69';
    ctx.beginPath();
    ctx.ellipse(32, 36, 26, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shimmering Pool Water
    ctx.fillStyle = '#4ea3b6';
    ctx.beginPath();
    ctx.ellipse(32, 36, 24, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Water highlights
    ctx.fillStyle = '#8ee2f0';
    ctx.fillRect(20, 32, 8, 2);
    ctx.fillRect(34, 38, 12, 2);
    ctx.fillStyle = '#d4f7fc';
    ctx.fillRect(22, 33, 4, 1);
    ctx.fillRect(36, 39, 6, 1);

    // Central stone pillar
    ctx.fillStyle = '#6b707a';
    ctx.fillRect(29, 20, 6, 18);
    ctx.fillStyle = '#9aa0ab';
    ctx.fillRect(29, 20, 2, 18);

    // Upper small basin
    ctx.fillStyle = '#828791';
    ctx.beginPath();
    ctx.ellipse(32, 18, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Water jet
    ctx.fillStyle = '#d4f7fc';
    ctx.fillRect(31, 8, 2, 8);
    ctx.fillRect(30, 9, 4, 2);
  });

  // 11. Campus Bulletin Board (32x32)
  addTexture('prop_bulletin', 32, 32, (ctx) => {
    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(4, 28, 24, 3);

    // Posts
    ctx.fillStyle = '#4a2f1b';
    ctx.fillRect(6, 14, 3, 16);
    ctx.fillRect(23, 14, 3, 16);

    // Frame
    ctx.fillStyle = '#6d4323';
    ctx.fillRect(2, 2, 28, 20);
    // Cork
    ctx.fillStyle = '#c79d67';
    ctx.fillRect(4, 4, 24, 16);

    // Notes
    ctx.fillStyle = '#fcebb6';
    ctx.fillRect(6, 6, 6, 6);
    ctx.fillStyle = '#f5c6cb';
    ctx.fillRect(14, 8, 5, 5);
    ctx.fillStyle = '#bee5eb';
    ctx.fillRect(21, 6, 5, 7);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(8, 13, 8, 5);

    // Pushpins
    ctx.fillStyle = '#e3342f';
    ctx.fillRect(8, 5, 2, 2);
    ctx.fillStyle = '#3490dc';
    ctx.fillRect(16, 7, 2, 2);
  });

  // 12. Classroom Desk & Chair (32x32)
  addTexture('prop_desk', 32, 32, (ctx) => {
    // Chair behind desk
    ctx.fillStyle = '#613b1f';
    ctx.fillRect(10, 4, 12, 3);
    ctx.fillStyle = '#7a4e2c';
    ctx.fillRect(11, 7, 10, 4);

    // Desk surface
    ctx.fillStyle = '#b88a56';
    ctx.fillRect(4, 12, 24, 12);
    ctx.fillStyle = '#d4a570';
    ctx.fillRect(4, 12, 24, 2);
    ctx.fillStyle = '#8f6437';
    ctx.fillRect(4, 22, 24, 2);

    // Legs
    ctx.fillStyle = '#2d2e33';
    ctx.fillRect(5, 24, 2, 6);
    ctx.fillRect(25, 24, 2, 6);

    // Notebook & pencil on desk
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(8, 14, 6, 7);
    ctx.fillStyle = '#4c7aa8';
    ctx.fillRect(8, 14, 1, 7);
    ctx.fillStyle = '#f6993f';
    ctx.fillRect(16, 17, 5, 1);
  });

  // 13. Classroom Blackboard (64x32)
  addTexture('prop_blackboard', 64, 32, (ctx) => {
    // Wood frame
    ctx.fillStyle = '#613b1f';
    ctx.fillRect(0, 0, 64, 32);
    ctx.fillStyle = '#7d4f2c';
    ctx.fillRect(1, 1, 62, 30);

    // Green slate board
    ctx.fillStyle = '#234431';
    ctx.fillRect(3, 3, 58, 25);
    ctx.fillStyle = '#2d533d';
    ctx.fillRect(3, 3, 58, 3);

    // Chalk writings & formulas
    ctx.fillStyle = '#e8f0eb';
    // Title
    ctx.fillRect(8, 7, 24, 1);
    ctx.fillRect(10, 10, 18, 1);
    // Formulas / notes
    ctx.fillRect(38, 7, 16, 1);
    ctx.fillRect(38, 11, 20, 1);
    ctx.fillRect(8, 16, 28, 1);
    ctx.fillRect(8, 20, 45, 1);

    // Chalk tray & chalk piece
    ctx.fillStyle = '#8d5b35';
    ctx.fillRect(2, 28, 60, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(28, 27, 4, 2);
    ctx.fillStyle = '#fceb77';
    ctx.fillRect(34, 27, 3, 2);
  });

  // 14. Library Bookshelf (32x48)
  addTexture('prop_bookshelf', 32, 48, (ctx) => {
    // Oak casing
    ctx.fillStyle = '#613b1f';
    ctx.fillRect(0, 0, 32, 48);
    ctx.fillStyle = '#82522c';
    ctx.fillRect(2, 2, 28, 44);

    // Shelves
    const shelvesY = [14, 28, 42];
    shelvesY.forEach((sy) => {
      ctx.fillStyle = '#523016';
      ctx.fillRect(2, sy, 28, 2);
    });

    // Books on shelves
    const bookColors = ['#ad362b', '#2c598a', '#2f7845', '#cf8e27', '#6b3687', '#9c5e31'];
    // Row 1
    let bx = 3;
    while (bx < 28) {
      const bw = (bx % 2 === 0) ? 3 : 2;
      const bh = 9 + (bx % 3);
      const color = bookColors[(bx * 3) % bookColors.length];
      ctx.fillStyle = color;
      ctx.fillRect(bx, 14 - bh, bw, bh);
      bx += bw + 1;
    }
    // Row 2
    bx = 3;
    while (bx < 28) {
      const bw = (bx % 3 === 0) ? 3 : 2;
      const bh = 8 + ((bx * 2) % 4);
      const color = bookColors[(bx * 7) % bookColors.length];
      ctx.fillStyle = color;
      ctx.fillRect(bx, 28 - bh, bw, bh);
      bx += bw + 1;
    }
    // Row 3
    bx = 4;
    while (bx < 27) {
      const bw = 2;
      const bh = 9 + (bx % 2);
      const color = bookColors[(bx * 5) % bookColors.length];
      ctx.fillStyle = color;
      ctx.fillRect(bx, 42 - bh, bw, bh);
      bx += bw + 1;
    }
  });

  // 15. Shrub / Bush (32x32)
  addTexture('prop_shrub', 32, 32, (ctx) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(16, 26, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#264a13';
    ctx.beginPath();
    ctx.arc(16, 18, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3e7520';
    ctx.beginPath();
    ctx.arc(15, 16, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#599c2d';
    ctx.beginPath();
    ctx.arc(13, 14, 6, 0, Math.PI * 2);
    ctx.fill();

    // Red berries
    ctx.fillStyle = '#d94141';
    ctx.fillRect(10, 15, 2, 2);
    ctx.fillRect(18, 12, 2, 2);
    ctx.fillRect(20, 19, 2, 2);
    ctx.fillRect(14, 21, 2, 2);
  });

  // 16. Vintage Campus Lamp Post (16x48)
  addTexture('prop_lamppost', 16, 48, (ctx) => {
    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(8, 45, 6, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base & Post
    ctx.fillStyle = '#25262c';
    ctx.fillRect(5, 42, 6, 4);
    ctx.fillRect(7, 14, 2, 28);

    // Bracket
    ctx.fillRect(5, 14, 6, 2);

    // Lantern Cap & Frame
    ctx.fillStyle = '#1c1d22';
    ctx.fillRect(4, 5, 8, 3);
    ctx.fillRect(3, 7, 10, 2);
    ctx.fillRect(4, 13, 8, 2);
    ctx.fillRect(4, 9, 1, 4);
    ctx.fillRect(11, 9, 1, 4);

    // Warm Amber Glowing Glass
    ctx.fillStyle = '#fadb63';
    ctx.fillRect(5, 9, 6, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(6, 10, 2, 2);
  });

  // 17. Campus Window (for interior & exterior walls) (32x32)
  addTexture('tile_window', 32, 32, (ctx) => {
    // Wall backdrop
    ctx.fillStyle = '#ded5be';
    ctx.fillRect(0, 0, 32, 32);

    // Window frame
    ctx.fillStyle = '#613b1f';
    ctx.fillRect(4, 4, 24, 24);
    // Sill
    ctx.fillStyle = '#7d4f2c';
    ctx.fillRect(3, 26, 26, 3);

    // Sky glass
    ctx.fillStyle = '#89cff0';
    ctx.fillRect(6, 6, 9, 9);
    ctx.fillRect(17, 6, 9, 9);
    ctx.fillRect(6, 17, 9, 8);
    ctx.fillRect(17, 17, 9, 8);

    // Sun gleam
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(7, 7, 3, 3);
    ctx.fillRect(18, 7, 3, 3);
  });
}

/**
 * Generates Rocky's casual sprite sheet (T-shirt & track pants).
 * Indian brown skin, straight black hair, glasses, athletic 5'11" proportion.
 * Dimensions: 128x128 total (4 cols x 4 rows of 32x32 frames)
 *
 * Rows:
 *   0: Down  (frames 0..3)
 *   1: Left  (frames 4..7)
 *   2: Right (frames 8..11)
 *   3: Up    (frames 12..15)
 */
export function generateRockySpriteSheet(scene) {
  const frameW = 32;
  const frameH = 32;
  const sheetW = frameW * 4;
  const sheetH = frameH * 4;

  const { canvas, ctx } = createPixelCanvas(sheetW, sheetH);

  // Palette: Indian brown skin, straight black hair, glasses, olive t-shirt, track pants
  const C = {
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
    tshirt: '#2f5638',
    tshirtLight: '#3d6f49',
    tshirtShadow: '#1e3824',
    collar: '#213d28',
    pants: '#23262d',
    pantsStripe: '#e4e7ed',
    pantsShadow: '#16171b',
    shoes: '#f2f4f8',
    shoesAccent: '#353a45',
    shoesSole: '#18191d',
  };

  const drawPixel = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  };

  const drawRect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  const drawFrame = (col, row, dir, step) => {
    const ox = col * frameW;
    const oy = row * frameH;
    const bob = (step === 1 || step === 3) ? 1 : 0; // Walking step bob

    if (dir === 'down') {
      // --- DOWN FACING ---
      // Hair Back/Sides
      drawRect(ox + 10, oy + 1 + bob, 12, 10, C.hair);
      drawRect(ox + 9, oy + 3 + bob, 14, 7, C.hair);

      // Face base (taller, athletic jawline at oy + 11)
      drawRect(ox + 11, oy + 3 + bob, 10, 8, C.skin);
      drawRect(ox + 12, oy + 10 + bob, 8, 2, C.skin);

      // Straight black hair front & bangs (neat modern straight cut)
      drawRect(ox + 10, oy + 1 + bob, 12, 3, C.hairLight);
      drawRect(ox + 10, oy + 3 + bob, 2, 4, C.hair);
      drawRect(ox + 20, oy + 3 + bob, 2, 4, C.hair);
      drawRect(ox + 12, oy + 3 + bob, 7, 2, C.hairLight);

      // Glasses & Eyes
      // Left eye/lens
      drawRect(ox + 11, oy + 6 + bob, 4, 3, C.glassesFrame);
      drawRect(ox + 12, oy + 7 + bob, 2, 1, C.glassesLens);
      drawPixel(ox + 12, oy + 7 + bob, C.glassesGlint);
      drawPixel(ox + 13, oy + 7 + bob, C.eyes);

      // Bridge of glasses
      drawPixel(ox + 15, oy + 6 + bob, C.glassesFrame);

      // Right eye/lens
      drawRect(ox + 16, oy + 6 + bob, 4, 3, C.glassesFrame);
      drawRect(ox + 17, oy + 7 + bob, 2, 1, C.glassesLens);
      drawPixel(ox + 17, oy + 7 + bob, C.glassesGlint);
      drawPixel(ox + 18, oy + 7 + bob, C.eyes);

      // Athletic Neck
      drawRect(ox + 13, oy + 11 + bob, 6, 2, C.skinShadow);

      // T-shirt Torso (Broad athletic shoulders: 14px wide, ox + 9..22)
      drawRect(ox + 9, oy + 13 + bob, 14, 7, C.tshirt);
      drawRect(ox + 13, oy + 13 + bob, 6, 2, C.collar);
      drawRect(ox + 10, oy + 14 + bob, 12, 1, C.tshirtLight);
      drawRect(ox + 9, oy + 18 + bob, 14, 2, C.tshirtShadow);

      // Arms (Muscular forearms)
      const armOffL = step === 1 ? -1 : (step === 3 ? 1 : 0);
      const armOffR = step === 1 ? 1 : (step === 3 ? -1 : 0);
      // Left arm (T-shirt sleeve + skin forearm)
      drawRect(ox + 8, oy + 14 + bob + armOffL, 2, 3, C.tshirt);
      drawRect(ox + 8, oy + 17 + bob + armOffL, 2, 4, C.skin);
      // Right arm
      drawRect(ox + 22, oy + 14 + bob + armOffR, 2, 3, C.tshirt);
      drawRect(ox + 22, oy + 17 + bob + armOffR, 2, 4, C.skin);

      // Track Pants (Long athletic legs)
      let legLY = oy + 20;
      let legRY = oy + 20;
      if (step === 1) { legLY += 1; legRY -= 1; }
      else if (step === 3) { legLY -= 1; legRY += 1; }

      // Left leg
      drawRect(ox + 10, legLY, 5, 8, C.pants);
      drawPixel(ox + 10, legLY + 1, C.pantsStripe);
      drawPixel(ox + 10, legLY + 3, C.pantsStripe);
      drawPixel(ox + 10, legLY + 5, C.pantsStripe);
      drawRect(ox + 10, legLY + 7, 5, 1, C.pantsShadow);

      // Right leg
      drawRect(ox + 17, legRY, 5, 8, C.pants);
      drawPixel(ox + 21, legRY + 1, C.pantsStripe);
      drawPixel(ox + 21, legRY + 3, C.pantsStripe);
      drawPixel(ox + 21, legRY + 5, C.pantsStripe);
      drawRect(ox + 17, legRY + 7, 5, 1, C.pantsShadow);

      // Athletic Sneakers (White with dark accents)
      drawRect(ox + 10, legLY + 8, 5, 2, C.shoes);
      drawPixel(ox + 12, legLY + 8, C.shoesAccent);
      drawRect(ox + 9, legLY + 10, 6, 1, C.shoesSole);

      drawRect(ox + 17, legRY + 8, 5, 2, C.shoes);
      drawPixel(ox + 19, legRY + 8, C.shoesAccent);
      drawRect(ox + 17, legRY + 10, 6, 1, C.shoesSole);

    } else if (dir === 'up') {
      // --- UP FACING (BACK) ---
      // Straight black hair back
      drawRect(ox + 10, oy + 1 + bob, 12, 10, C.hair);
      drawRect(ox + 9, oy + 3 + bob, 14, 7, C.hairDark);
      drawRect(ox + 11, oy + 2 + bob, 10, 3, C.hairLight);
      // Clean tapered neckline
      drawRect(ox + 12, oy + 10 + bob, 8, 2, C.hair);
      drawRect(ox + 13, oy + 11 + bob, 6, 2, C.skinShadow);

      // T-shirt Back (broad athletic back)
      drawRect(ox + 9, oy + 13 + bob, 14, 7, C.tshirt);
      drawRect(ox + 12, oy + 13 + bob, 8, 1, C.collar);
      drawRect(ox + 10, oy + 14 + bob, 12, 1, C.tshirtLight);
      drawRect(ox + 9, oy + 18 + bob, 14, 2, C.tshirtShadow);

      // Arms Back
      const armOffL = step === 1 ? -1 : (step === 3 ? 1 : 0);
      const armOffR = step === 1 ? 1 : (step === 3 ? -1 : 0);
      drawRect(ox + 8, oy + 14 + bob + armOffL, 2, 3, C.tshirt);
      drawRect(ox + 8, oy + 17 + bob + armOffL, 2, 4, C.skin);
      drawRect(ox + 22, oy + 14 + bob + armOffR, 2, 3, C.tshirt);
      drawRect(ox + 22, oy + 17 + bob + armOffR, 2, 4, C.skin);

      // Track Pants
      let legLY = oy + 20;
      let legRY = oy + 20;
      if (step === 1) { legLY += 1; legRY -= 1; }
      else if (step === 3) { legLY -= 1; legRY += 1; }

      drawRect(ox + 10, legLY, 5, 8, C.pants);
      drawPixel(ox + 10, legLY + 1, C.pantsStripe);
      drawPixel(ox + 10, legLY + 3, C.pantsStripe);
      drawPixel(ox + 10, legLY + 5, C.pantsStripe);
      drawRect(ox + 10, legLY + 7, 5, 1, C.pantsShadow);

      drawRect(ox + 17, legRY, 5, 8, C.pants);
      drawPixel(ox + 21, legRY + 1, C.pantsStripe);
      drawPixel(ox + 21, legRY + 3, C.pantsStripe);
      drawPixel(ox + 21, legRY + 5, C.pantsStripe);
      drawRect(ox + 17, legRY + 7, 5, 1, C.pantsShadow);

      // Shoes Back
      drawRect(ox + 10, legLY + 8, 5, 2, C.shoes);
      drawRect(ox + 10, legLY + 10, 5, 1, C.shoesSole);
      drawRect(ox + 17, legRY + 8, 5, 2, C.shoes);
      drawRect(ox + 17, legRY + 10, 5, 1, C.shoesSole);

    } else if (dir === 'left') {
      // --- LEFT PROFILE ---
      // Hair Back & Top
      drawRect(ox + 12, oy + 1 + bob, 9, 10, C.hair);
      drawRect(ox + 17, oy + 3 + bob, 4, 7, C.hairDark);
      drawRect(ox + 13, oy + 1 + bob, 6, 3, C.hairLight);

      // Face Profile
      drawRect(ox + 10, oy + 3 + bob, 7, 8, C.skin);
      drawRect(ox + 9, oy + 6 + bob, 2, 3, C.skin); // Nose

      // Glasses Profile (Dark frame + temple line)
      drawRect(ox + 9, oy + 6 + bob, 4, 3, C.glassesFrame);
      drawPixel(ox + 10, oy + 7 + bob, C.glassesLens);
      drawPixel(ox + 10, oy + 6 + bob, C.glassesGlint);
      drawRect(ox + 12, oy + 6 + bob, 4, 1, C.glassesFrame); // temple arm

      // T-shirt Torso Profile
      drawRect(ox + 11, oy + 13 + bob, 10, 7, C.tshirt);
      drawRect(ox + 10, oy + 13 + bob, 3, 2, C.collar);

      // Arm Left in stride
      const armAngle = step === 1 ? -2 : (step === 3 ? 2 : 0);
      drawRect(ox + 13 + armAngle, oy + 14 + bob, 3, 3, C.tshirt);
      drawRect(ox + 13 + armAngle, oy + 17 + bob, 2, 4, C.skin);

      // Legs in stride
      const strideFwd = step === 1 ? -2 : (step === 3 ? 2 : 0);
      const strideBwd = step === 1 ? 2 : (step === 3 ? -2 : 0);

      drawRect(ox + 13 + strideFwd, oy + 20, 5, 8, C.pants);
      drawPixel(ox + 15 + strideFwd, oy + 22, C.pantsStripe);
      drawPixel(ox + 15 + strideFwd, oy + 25, C.pantsStripe);
      drawRect(ox + 12 + strideFwd, oy + 28, 6, 2, C.shoes);
      drawRect(ox + 11 + strideFwd, oy + 30, 7, 1, C.shoesSole);

      drawRect(ox + 15 + strideBwd, oy + 20, 4, 7, C.pantsShadow);
      drawRect(ox + 15 + strideBwd, oy + 27, 4, 2, C.shoes);
      drawRect(ox + 14 + strideBwd, oy + 29, 5, 1, C.shoesSole);

    } else if (dir === 'right') {
      // --- RIGHT PROFILE (Mirrored) ---
      // Hair Back & Top
      drawRect(ox + 11, oy + 1 + bob, 9, 10, C.hair);
      drawRect(ox + 11, oy + 3 + bob, 4, 7, C.hairDark);
      drawRect(ox + 13, oy + 1 + bob, 6, 3, C.hairLight);

      // Face Profile
      drawRect(ox + 15, oy + 3 + bob, 7, 8, C.skin);
      drawRect(ox + 21, oy + 6 + bob, 2, 3, C.skin); // Nose

      // Glasses Profile
      drawRect(ox + 19, oy + 6 + bob, 4, 3, C.glassesFrame);
      drawPixel(ox + 21, oy + 7 + bob, C.glassesLens);
      drawPixel(ox + 21, oy + 6 + bob, C.glassesGlint);
      drawRect(ox + 16, oy + 6 + bob, 4, 1, C.glassesFrame); // temple arm

      // T-shirt Torso
      drawRect(ox + 11, oy + 13 + bob, 10, 7, C.tshirt);
      drawRect(ox + 19, oy + 13 + bob, 3, 2, C.collar);

      // Arm Right in stride
      const armAngle = step === 1 ? 2 : (step === 3 ? -2 : 0);
      drawRect(ox + 16 + armAngle, oy + 14 + bob, 3, 3, C.tshirt);
      drawRect(ox + 17 + armAngle, oy + 17 + bob, 2, 4, C.skin);

      // Legs in stride
      const strideFwd = step === 1 ? 2 : (step === 3 ? -2 : 0);
      const strideBwd = step === 1 ? -2 : (step === 3 ? 2 : 0);

      drawRect(ox + 14 + strideFwd, oy + 20, 5, 8, C.pants);
      drawPixel(ox + 16 + strideFwd, oy + 22, C.pantsStripe);
      drawPixel(ox + 16 + strideFwd, oy + 25, C.pantsStripe);
      drawRect(ox + 14 + strideFwd, oy + 28, 6, 2, C.shoes);
      drawRect(ox + 14 + strideFwd, oy + 30, 7, 1, C.shoesSole);

      drawRect(ox + 13 + strideBwd, oy + 20, 4, 7, C.pantsShadow);
      drawRect(ox + 13 + strideBwd, oy + 27, 4, 2, C.shoes);
      drawRect(ox + 13 + strideBwd, oy + 29, 5, 1, C.shoesSole);
    }
  };

  for (let step = 0; step < 4; step++) {
    drawFrame(step, 0, 'down', step);
    drawFrame(step, 1, 'left', step);
    drawFrame(step, 2, 'right', step);
    drawFrame(step, 3, 'up', step);
  }

  if (scene.textures.exists('rocky')) {
    scene.textures.remove('rocky');
  }
  scene.textures.addSpriteSheet('rocky', canvas, {
    frameWidth: 32,
    frameHeight: 32,
  });
}

/**
 * Generates Rocky's formal outfit sprite sheet (Oxford blue shirt, slacks, leather shoes).
 * Created for future formal/story occasions.
 * Dimensions: 128x128 total (4 cols x 4 rows of 32x32 frames)
 */
export function generateRockyFormalSpriteSheet(scene) {
  const frameW = 32;
  const frameH = 32;
  const sheetW = frameW * 4;
  const sheetH = frameH * 4;

  const { canvas, ctx } = createPixelCanvas(sheetW, sheetH);

  // Palette: Same skin/hair/glasses, formal light blue button-down, dark trousers, brown shoes
  const C = {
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
    shirt: '#bfd8f2',
    shirtLight: '#d6e7f7',
    shirtShadow: '#9ebfe0',
    collar: '#a9c8e8',
    buttons: '#ffffff',
    belt: '#362114',
    buckle: '#d4af37',
    trousers: '#242938',
    trousersShadow: '#191c26',
    shoes: '#3d2616',
    shoesSole: '#1f130a',
    watch: '#d4af37',
  };

  const drawPixel = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  };

  const drawRect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  const drawFrame = (col, row, dir, step) => {
    const ox = col * frameW;
    const oy = row * frameH;
    const bob = (step === 1 || step === 3) ? 1 : 0;

    if (dir === 'down') {
      // Head
      drawRect(ox + 10, oy + 1 + bob, 12, 10, C.hair);
      drawRect(ox + 9, oy + 3 + bob, 14, 7, C.hair);
      drawRect(ox + 11, oy + 3 + bob, 10, 8, C.skin);
      drawRect(ox + 12, oy + 10 + bob, 8, 2, C.skin);

      // Hair
      drawRect(ox + 10, oy + 1 + bob, 12, 3, C.hairLight);
      drawRect(ox + 10, oy + 3 + bob, 2, 4, C.hair);
      drawRect(ox + 20, oy + 3 + bob, 2, 4, C.hair);
      drawRect(ox + 12, oy + 3 + bob, 7, 2, C.hairLight);

      // Glasses & Eyes
      drawRect(ox + 11, oy + 6 + bob, 4, 3, C.glassesFrame);
      drawRect(ox + 12, oy + 7 + bob, 2, 1, C.glassesLens);
      drawPixel(ox + 12, oy + 7 + bob, C.glassesGlint);
      drawPixel(ox + 13, oy + 7 + bob, C.eyes);
      drawPixel(ox + 15, oy + 6 + bob, C.glassesFrame);
      drawRect(ox + 16, oy + 6 + bob, 4, 3, C.glassesFrame);
      drawRect(ox + 17, oy + 7 + bob, 2, 1, C.glassesLens);
      drawPixel(ox + 17, oy + 7 + bob, C.glassesGlint);
      drawPixel(ox + 18, oy + 7 + bob, C.eyes);

      // Neck
      drawRect(ox + 13, oy + 11 + bob, 6, 2, C.skinShadow);

      // Formal Oxford Button-Down Shirt
      drawRect(ox + 9, oy + 13 + bob, 14, 7, C.shirt);
      // Collar wings
      drawRect(ox + 12, oy + 13 + bob, 3, 2, C.collar);
      drawRect(ox + 17, oy + 13 + bob, 3, 2, C.collar);
      // Placket & Buttons
      drawRect(ox + 15, oy + 14 + bob, 2, 6, C.shirtShadow);
      drawPixel(ox + 15, oy + 15 + bob, C.buttons);
      drawPixel(ox + 15, oy + 17 + bob, C.buttons);

      // Leather Belt
      drawRect(ox + 9, oy + 19 + bob, 14, 2, C.belt);
      drawRect(ox + 15, oy + 19 + bob, 2, 2, C.buckle);

      // Arms (Rolled-up sleeves)
      const armOffL = step === 1 ? -1 : (step === 3 ? 1 : 0);
      const armOffR = step === 1 ? 1 : (step === 3 ? -1 : 0);
      drawRect(ox + 8, oy + 14 + bob + armOffL, 2, 3, C.shirt);
      drawRect(ox + 8, oy + 17 + bob + armOffL, 2, 4, C.skin);
      // Gold watch on left wrist
      drawRect(ox + 8, oy + 20 + bob + armOffL, 2, 1, C.watch);

      drawRect(ox + 22, oy + 14 + bob + armOffR, 2, 3, C.shirt);
      drawRect(ox + 22, oy + 17 + bob + armOffR, 2, 4, C.skin);

      // Tailored Trousers
      let legLY = oy + 21;
      let legRY = oy + 21;
      if (step === 1) { legLY += 1; legRY -= 1; }
      else if (step === 3) { legLY -= 1; legRY += 1; }

      drawRect(ox + 10, legLY, 5, 7, C.trousers);
      drawRect(ox + 17, legRY, 5, 7, C.trousers);

      // Leather Oxford Shoes
      drawRect(ox + 10, legLY + 7, 5, 2, C.shoes);
      drawRect(ox + 9, legLY + 9, 6, 1, C.shoesSole);

      drawRect(ox + 17, legRY + 7, 5, 2, C.shoes);
      drawRect(ox + 17, legRY + 9, 6, 1, C.shoesSole);

    } else if (dir === 'up') {
      // Back
      drawRect(ox + 10, oy + 1 + bob, 12, 10, C.hair);
      drawRect(ox + 9, oy + 3 + bob, 14, 7, C.hairDark);
      drawRect(ox + 11, oy + 2 + bob, 10, 3, C.hairLight);
      drawRect(ox + 12, oy + 10 + bob, 8, 2, C.hair);
      drawRect(ox + 13, oy + 11 + bob, 6, 2, C.skinShadow);

      // Shirt Back
      drawRect(ox + 9, oy + 13 + bob, 14, 7, C.shirt);
      drawRect(ox + 12, oy + 13 + bob, 8, 1, C.collar);
      drawRect(ox + 9, oy + 19 + bob, 14, 2, C.belt);

      // Arms
      const armOffL = step === 1 ? -1 : (step === 3 ? 1 : 0);
      const armOffR = step === 1 ? 1 : (step === 3 ? -1 : 0);
      drawRect(ox + 8, oy + 14 + bob + armOffL, 2, 3, C.shirt);
      drawRect(ox + 8, oy + 17 + bob + armOffL, 2, 4, C.skin);
      drawRect(ox + 22, oy + 14 + bob + armOffR, 2, 3, C.shirt);
      drawRect(ox + 22, oy + 17 + bob + armOffR, 2, 4, C.skin);

      // Trousers & Shoes
      let legLY = oy + 21;
      let legRY = oy + 21;
      if (step === 1) { legLY += 1; legRY -= 1; }
      else if (step === 3) { legLY -= 1; legRY += 1; }

      drawRect(ox + 10, legLY, 5, 7, C.trousers);
      drawRect(ox + 17, legRY, 5, 7, C.trousers);
      drawRect(ox + 10, legLY + 7, 5, 2, C.shoes);
      drawRect(ox + 10, legLY + 9, 5, 1, C.shoesSole);
      drawRect(ox + 17, legRY + 7, 5, 2, C.shoes);
      drawRect(ox + 17, legRY + 9, 5, 1, C.shoesSole);

    } else if (dir === 'left') {
      // Left Profile
      drawRect(ox + 12, oy + 1 + bob, 9, 10, C.hair);
      drawRect(ox + 17, oy + 3 + bob, 4, 7, C.hairDark);
      drawRect(ox + 13, oy + 1 + bob, 6, 3, C.hairLight);
      drawRect(ox + 10, oy + 3 + bob, 7, 8, C.skin);
      drawRect(ox + 9, oy + 6 + bob, 2, 3, C.skin);
      drawRect(ox + 9, oy + 6 + bob, 4, 3, C.glassesFrame);
      drawPixel(ox + 10, oy + 7 + bob, C.glassesLens);
      drawPixel(ox + 10, oy + 6 + bob, C.glassesGlint);
      drawRect(ox + 12, oy + 6 + bob, 4, 1, C.glassesFrame);

      // Shirt Profile
      drawRect(ox + 11, oy + 13 + bob, 10, 7, C.shirt);
      drawRect(ox + 10, oy + 13 + bob, 3, 2, C.collar);
      drawRect(ox + 11, oy + 19 + bob, 10, 2, C.belt);

      // Arm
      const armAngle = step === 1 ? -2 : (step === 3 ? 2 : 0);
      drawRect(ox + 13 + armAngle, oy + 14 + bob, 3, 3, C.shirt);
      drawRect(ox + 13 + armAngle, oy + 17 + bob, 2, 4, C.skin);
      drawRect(ox + 13 + armAngle, oy + 20 + bob, 2, 1, C.watch);

      // Legs in stride
      const strideFwd = step === 1 ? -2 : (step === 3 ? 2 : 0);
      const strideBwd = step === 1 ? 2 : (step === 3 ? -2 : 0);

      drawRect(ox + 13 + strideFwd, oy + 21, 5, 7, C.trousers);
      drawRect(ox + 12 + strideFwd, oy + 28, 6, 2, C.shoes);
      drawRect(ox + 11 + strideFwd, oy + 30, 7, 1, C.shoesSole);

      drawRect(ox + 15 + strideBwd, oy + 21, 4, 6, C.trousersShadow);
      drawRect(ox + 15 + strideBwd, oy + 27, 4, 2, C.shoes);
      drawRect(ox + 14 + strideBwd, oy + 29, 5, 1, C.shoesSole);

    } else if (dir === 'right') {
      // Right Profile
      drawRect(ox + 11, oy + 1 + bob, 9, 10, C.hair);
      drawRect(ox + 11, oy + 3 + bob, 4, 7, C.hairDark);
      drawRect(ox + 13, oy + 1 + bob, 6, 3, C.hairLight);
      drawRect(ox + 15, oy + 3 + bob, 7, 8, C.skin);
      drawRect(ox + 21, oy + 6 + bob, 2, 3, C.skin);
      drawRect(ox + 19, oy + 6 + bob, 4, 3, C.glassesFrame);
      drawPixel(ox + 21, oy + 7 + bob, C.glassesLens);
      drawPixel(ox + 21, oy + 6 + bob, C.glassesGlint);
      drawRect(ox + 16, oy + 6 + bob, 4, 1, C.glassesFrame);

      // Shirt Profile
      drawRect(ox + 11, oy + 13 + bob, 10, 7, C.shirt);
      drawRect(ox + 19, oy + 13 + bob, 3, 2, C.collar);
      drawRect(ox + 11, oy + 19 + bob, 10, 2, C.belt);

      // Arm
      const armAngle = step === 1 ? 2 : (step === 3 ? -2 : 0);
      drawRect(ox + 16 + armAngle, oy + 14 + bob, 3, 3, C.shirt);
      drawRect(ox + 17 + armAngle, oy + 17 + bob, 2, 4, C.skin);

      // Legs in stride
      const strideFwd = step === 1 ? 2 : (step === 3 ? -2 : 0);
      const strideBwd = step === 1 ? -2 : (step === 3 ? 2 : 0);

      drawRect(ox + 14 + strideFwd, oy + 21, 5, 7, C.trousers);
      drawRect(ox + 14 + strideFwd, oy + 28, 6, 2, C.shoes);
      drawRect(ox + 14 + strideFwd, oy + 30, 7, 1, C.shoesSole);

      drawRect(ox + 13 + strideBwd, oy + 21, 4, 6, C.trousersShadow);
      drawRect(ox + 13 + strideBwd, oy + 27, 4, 2, C.shoes);
      drawRect(ox + 13 + strideBwd, oy + 29, 5, 1, C.shoesSole);
    }
  };

  for (let step = 0; step < 4; step++) {
    drawFrame(step, 0, 'down', step);
    drawFrame(step, 1, 'left', step);
    drawFrame(step, 2, 'right', step);
    drawFrame(step, 3, 'up', step);
  }

  if (scene.textures.exists('rocky_formal')) {
    scene.textures.remove('rocky_formal');
  }
  scene.textures.addSpriteSheet('rocky_formal', canvas, {
    frameWidth: 32,
    frameHeight: 32,
  });
}

/**
 * Generates pixel-art textures tailored for the historical BPUT Rourkela campus.
 * Includes roads, sidewalks, campus lawns, earthy outskirts, architectural roofs,
 * building facades, open entrances, permanently sealed hostel connecting doors,
 * main gate pillars, canteen tables, flowerbeds, and signposts.
 */
export function generateBPUTCampusAssets(scene) {
  const addTexture = (key, w, h, drawFn) => {
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }
    const { canvas, ctx } = createPixelCanvas(w, h);
    drawFn(ctx, w, h);
    scene.textures.addCanvas(key, canvas);
  };

  // 1. Campus Grass Variant (Cozy Lush Green Lawn) (32x32)
  addTexture('bput_grass', 32, 32, (ctx) => {
    ctx.fillStyle = '#538d32';
    ctx.fillRect(0, 0, 32, 32);

    ctx.fillStyle = '#62a03c';
    const tufts = [[3, 5], [14, 10], [25, 6], [8, 22], [20, 26], [28, 17]];
    tufts.forEach(([x, y]) => {
      ctx.fillRect(x, y, 2, 2);
      ctx.fillRect(x + 1, y - 1, 1, 2);
    });

    ctx.fillStyle = '#447627';
    [[4, 8], [15, 13], [26, 9], [9, 25], [21, 29]].forEach(([x, y]) => {
      ctx.fillRect(x, y, 2, 1);
    });
  });

  // 2. Park Lawn Variant (Manicured bright green for BPUT Park) (32x32)
  addTexture('bput_park_grass', 32, 32, (ctx) => {
    ctx.fillStyle = '#5da339';
    ctx.fillRect(0, 0, 32, 32);

    ctx.fillStyle = '#6fb847';
    ctx.fillRect(0, 0, 32, 16);

    ctx.fillStyle = '#529331';
    ctx.fillRect(4, 6, 2, 1);
    ctx.fillRect(19, 10, 2, 1);
    ctx.fillRect(10, 24, 2, 1);
    ctx.fillRect(26, 22, 2, 1);
  });

  // 3. Red-Earth / Campus Outskirts Terrain (Odisha laterite earth border) (32x32)
  addTexture('bput_earth', 32, 32, (ctx) => {
    ctx.fillStyle = '#8b6f4e';
    ctx.fillRect(0, 0, 32, 32);

    ctx.fillStyle = '#795f41';
    [[4, 4], [18, 8], [10, 18], [26, 24], [6, 27]].forEach(([x, y]) => {
      ctx.fillRect(x, y, 4, 2);
    });

    ctx.fillStyle = '#628538';
    [[2, 12], [22, 4], [15, 25], [28, 14]].forEach(([x, y]) => {
      ctx.fillRect(x, y, 3, 2);
    });
  });

  // 4. Asphalt Road Base (32x32)
  addTexture('bput_road', 32, 32, (ctx) => {
    ctx.fillStyle = '#43464f';
    ctx.fillRect(0, 0, 32, 32);

    // Subtle aggregate texture
    ctx.fillStyle = '#4e525c';
    [[5, 7], [18, 4], [26, 15], [9, 23], [22, 27], [13, 14]].forEach(([x, y]) => {
      ctx.fillRect(x, y, 2, 1);
    });
    ctx.fillStyle = '#383b43';
    [[11, 6], [24, 10], [4, 19], [19, 22], [28, 29]].forEach(([x, y]) => {
      ctx.fillRect(x, y, 2, 1);
    });
  });

  // 5. Asphalt Road Horizontal Dashed Marking (32x32)
  addTexture('bput_road_h', 32, 32, (ctx) => {
    ctx.fillStyle = '#43464f';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#4e525c';
    ctx.fillRect(4, 6, 2, 1);
    ctx.fillRect(22, 25, 2, 1);

    // Center dashed yellow-white road line
    ctx.fillStyle = '#e5dcc5';
    ctx.fillRect(6, 15, 16, 2);
  });

  // 6. Asphalt Road Vertical Dashed Marking (32x32)
  addTexture('bput_road_v', 32, 32, (ctx) => {
    ctx.fillStyle = '#43464f';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#4e525c';
    ctx.fillRect(6, 4, 1, 2);
    ctx.fillRect(25, 22, 1, 2);

    ctx.fillStyle = '#e5dcc5';
    ctx.fillRect(15, 6, 2, 16);
  });

  // 7. Paved Concrete Plaza / Campus Courtyard Tile (32x32)
  addTexture('bput_plaza', 32, 32, (ctx) => {
    ctx.fillStyle = '#cfc7b8';
    ctx.fillRect(0, 0, 32, 32);

    ctx.fillStyle = '#b4ab9a';
    ctx.fillRect(0, 0, 32, 1);
    ctx.fillRect(0, 16, 32, 1);
    ctx.fillRect(0, 0, 1, 32);
    ctx.fillRect(16, 0, 1, 32);

    ctx.fillStyle = '#e0d9cc';
    ctx.fillRect(2, 2, 13, 1);
    ctx.fillRect(18, 18, 13, 1);
  });

  // 8. Roundabout / Abhigyan Chowk Centerpiece (64x64)
  addTexture('bput_chowk', 64, 64, (ctx) => {
    // Outer stone curb
    ctx.fillStyle = '#d9d2c5';
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fill();

    // Inner painted curb ring
    ctx.fillStyle = '#383b43';
    ctx.beginPath();
    ctx.arc(32, 32, 25, 0, Math.PI * 2);
    ctx.fill();

    // Green garden circle
    ctx.fillStyle = '#538d32';
    ctx.beginPath();
    ctx.arc(32, 32, 22, 0, Math.PI * 2);
    ctx.fill();

    // Flower ring
    ctx.fillStyle = '#f2c14e';
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4;
      ctx.fillRect(Math.round(32 + Math.cos(ang) * 14) - 2, Math.round(32 + Math.sin(ang) * 14) - 2, 4, 4);
    }

    // Central stone pedestal
    ctx.fillStyle = '#c4baa8';
    ctx.fillRect(24, 24, 16, 16);
    ctx.fillStyle = '#ebe4d6';
    ctx.fillRect(26, 26, 12, 12);
    ctx.fillStyle = '#994132';
    ctx.fillRect(29, 28, 6, 8);
  });

  // 9. Roof Tiles (Terracotta, Academic Slate, Hostel Concrete, Auditorium) (32x32)
  const makeRoof = (key, base, light, dark, ridge) => {
    addTexture(key, 32, 32, (ctx) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 32, 32);

      // Subtle architectural roof panels/tiles
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, 32, 3);
      ctx.fillRect(2, 10, 28, 2);
      ctx.fillRect(2, 22, 28, 2);

      ctx.fillStyle = dark;
      ctx.fillRect(0, 29, 32, 3);
      ctx.fillRect(0, 16, 32, 1);
      ctx.fillRect(16, 0, 1, 32);

      if (ridge) {
        ctx.fillStyle = ridge;
        ctx.fillRect(0, 6, 32, 1);
      }
    });
  };

  makeRoof('bput_roof_academic', '#6c7a89', '#8393a3', '#525e6b', '#98a7b5');
  makeRoof('bput_roof_cupgs', '#8f4739', '#a85a4a', '#6b3227', '#bd6c5c');
  makeRoof('bput_roof_admin', '#56697d', '#6e8399', '#3f4e5e', '#879cb3');
  makeRoof('bput_roof_auditorium', '#4d5d75', '#687b99', '#384559', '#9ab0cf');
  makeRoof('bput_roof_hostel', '#9b7b56', '#b3916a', '#785d3e', '#c7a781');
  makeRoof('bput_roof_canteen', '#a35d3b', '#bd734e', '#7d4429', '#cf8965');
  makeRoof('bput_roof_quarters', '#7d6e62', '#948477', '#5e5248', '#ab9b8e');

  // 10. Building Facades (Front Wall with Windows) (32x32)
  const makeFacade = (key, wallColor, trimColor, windowColor) => {
    addTexture(key, 32, 32, (ctx) => {
      ctx.fillStyle = wallColor;
      ctx.fillRect(0, 0, 32, 32);

      // Upper shadow from overhanging roof
      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.fillRect(0, 0, 32, 4);

      // Base foundation plinth
      ctx.fillStyle = trimColor;
      ctx.fillRect(0, 26, 32, 6);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(0, 30, 32, 2);

      // Window frames (2 crisp windows per tile)
      [5, 19].forEach((wx) => {
        ctx.fillStyle = '#3b3532';
        ctx.fillRect(wx, 8, 8, 12);
        ctx.fillStyle = windowColor;
        ctx.fillRect(wx + 1, 9, 6, 10);
        // Window mullion & sky reflection
        ctx.fillStyle = '#3b3532';
        ctx.fillRect(wx + 1, 14, 6, 1);
        ctx.fillRect(wx + 4, 9, 1, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(wx + 2, 10, 2, 2);
      });
    });
  };

  makeFacade('bput_facade_cupgs', '#e6dac5', '#a65c4a', '#7fb9d9');
  makeFacade('bput_facade_admin', '#e8e4da', '#63768a', '#8ac4e6');
  makeFacade('bput_facade_academic', '#dfd8c8', '#707e8c', '#7fb9d9');
  makeFacade('bput_facade_hostel', '#e5d4b7', '#8c6943', '#7baec9');
  makeFacade('bput_facade_canteen', '#ecd7be', '#9e5c3b', '#9ad1eb');
  makeFacade('bput_facade_quarters', '#ded6cc', '#786a5e', '#88bbd6');

  // 11. Accessible Building Entrance Archway / Door (32x32)
  addTexture('bput_entrance', 32, 32, (ctx) => {
    ctx.fillStyle = '#d9cfbe';
    ctx.fillRect(0, 0, 32, 32);

    // Pillars on sides
    ctx.fillStyle = '#b8ac98';
    ctx.fillRect(2, 0, 4, 28);
    ctx.fillRect(26, 0, 4, 28);

    // Wide double entrance doors (open dark inviting doorway)
    ctx.fillStyle = '#3e2d22';
    ctx.fillRect(6, 4, 20, 22);
    ctx.fillStyle = '#5c4130';
    ctx.fillRect(8, 6, 7, 18);
    ctx.fillRect(17, 6, 7, 18);
    // Brass handles
    ctx.fillStyle = '#e5be53';
    ctx.fillRect(13, 15, 1, 3);
    ctx.fillRect(18, 15, 1, 3);

    // Stone entrance steps
    ctx.fillStyle = '#c4baa8';
    ctx.fillRect(4, 26, 24, 3);
    ctx.fillStyle = '#aba08e';
    ctx.fillRect(2, 29, 28, 3);
  });

  // 12. Permanently Closed / Sealed Connecting Doors (Ganga <-> Himalaya Bridge) (32x32)
  addTexture('bput_locked_door', 32, 32, (ctx) => {
    // Concrete corridor bridge frame
    ctx.fillStyle = '#9c8c78';
    ctx.fillRect(0, 0, 32, 32);

    // Heavy steel-reinforced sealed double doors
    ctx.fillStyle = '#474c54';
    ctx.fillRect(3, 3, 26, 26);
    ctx.fillStyle = '#5a606b';
    ctx.fillRect(5, 5, 10, 22);
    ctx.fillRect(17, 5, 10, 22);

    // Iron cross-bar & padlock indicating permanently closed
    ctx.fillStyle = '#24272c';
    ctx.fillRect(3, 14, 26, 4);
    ctx.fillStyle = '#c73e3a';
    ctx.fillRect(12, 12, 8, 8);
    ctx.fillStyle = '#f0c850';
    ctx.fillRect(14, 15, 4, 3);
  });

  // 13. BPUT Main Gate Pillar & Archway Section (32x48)
  addTexture('bput_gate_pillar', 32, 48, (ctx) => {
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(4, 42, 24, 5);

    // Brick & stone gate tower
    ctx.fillStyle = '#9e4b3a';
    ctx.fillRect(4, 8, 24, 36);
    ctx.fillStyle = '#e8decb';
    ctx.fillRect(2, 4, 28, 6);
    ctx.fillRect(2, 38, 28, 6);
    // Decorative bands
    ctx.fillStyle = '#d6c8b0';
    ctx.fillRect(4, 20, 24, 4);
    // Lantern globe on top
    ctx.fillStyle = '#fae078';
    ctx.fillRect(12, 0, 8, 4);
  });

  // 14. Campus Signpost (24x32)
  addTexture('bput_signpost', 24, 32, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(6, 28, 12, 3);

    // Post
    ctx.fillStyle = '#4d3522';
    ctx.fillRect(10, 14, 4, 16);

    // Sign board (university blue & gold trim)
    ctx.fillStyle = '#243c5a';
    ctx.fillRect(2, 4, 20, 12);
    ctx.fillStyle = '#e5be53';
    ctx.strokeRect(2.5, 4.5, 19, 11);

    // Text lines
    ctx.fillStyle = '#f5f0e1';
    ctx.fillRect(5, 7, 14, 2);
    ctx.fillRect(6, 11, 12, 2);
  });

  // 15. Canteen Outdoor Picnic Table (48x32)
  addTexture('bput_canteen_table', 48, 32, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(4, 26, 40, 4);

    // Top bench
    ctx.fillStyle = '#7d4d29';
    ctx.fillRect(8, 4, 32, 4);
    // Table top
    ctx.fillStyle = '#a86b38';
    ctx.fillRect(4, 10, 40, 12);
    ctx.fillStyle = '#c2814a';
    ctx.fillRect(4, 10, 40, 2);
    // Bottom bench
    ctx.fillStyle = '#7d4d29';
    ctx.fillRect(8, 24, 32, 4);
  });

  // 16. Colorful Campus Flowerbed (32x32)
  addTexture('bput_flowerbed', 32, 32, (ctx) => {
    // Stone planter border
    ctx.fillStyle = '#b5ac9c';
    ctx.fillRect(2, 4, 28, 24);
    // Rich soil
    ctx.fillStyle = '#523824';
    ctx.fillRect(4, 6, 24, 20);
    // Leaves
    ctx.fillStyle = '#3b7320';
    ctx.fillRect(5, 8, 22, 16);
    // Marigold, pink & white campus flowers
    const flowers = [
      [7, 10, '#f7b733'], [15, 9, '#f26b8a'], [22, 11, '#f7b733'],
      [10, 18, '#ffffff'], [18, 17, '#f7b733'], [23, 20, '#f26b8a'],
      [7, 20, '#f26b8a'], [14, 14, '#ffffff']
    ];
    flowers.forEach(([fx, fy, col]) => {
      ctx.fillStyle = col;
      ctx.fillRect(fx, fy, 3, 3);
    });
  });
}

/**
 * Generates pixel-art assets for enterable interiors (CUPGS & BPUT Canteen)
 * plus ambient drifting leaf particles for BPUT Park.
 */
export function generateInteriorAssets(scene) {
  const addTexture = (key, w, h, drawFn) => {
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }
    const { canvas, ctx } = createPixelCanvas(w, h);
    drawFn(ctx, w, h);
    scene.textures.addCanvas(key, canvas);
  };

  // 1. Drifting Pixel Leaf (8x8)
  addTexture('fx_leaf', 8, 8, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, 1, 3, 1);
    ctx.fillRect(1, 2, 5, 2);
    ctx.fillRect(2, 4, 4, 2);
    ctx.fillRect(4, 6, 2, 1);
    ctx.fillStyle = '#d9d9d9';
    ctx.fillRect(3, 2, 1, 3);
  });

  // 2. College Staircase Tile (32x32)
  addTexture('int_stairs', 32, 32, (ctx) => {
    ctx.fillStyle = '#a69d8e';
    ctx.fillRect(0, 0, 32, 32);

    // Individual ascending concrete steps with shadows
    for (let s = 0; s < 4; s++) {
      const sy = s * 8;
      ctx.fillStyle = '#cfc6b6';
      ctx.fillRect(2, sy, 28, 5);
      ctx.fillStyle = '#857c6e';
      ctx.fillRect(2, sy + 5, 28, 2);
      ctx.fillStyle = '#5c554a';
      ctx.fillRect(2, sy + 7, 28, 1);
    }

    // Iron side handrails
    ctx.fillStyle = '#40454f';
    ctx.fillRect(0, 0, 3, 32);
    ctx.fillRect(29, 0, 3, 32);
    ctx.fillStyle = '#687080';
    ctx.fillRect(1, 0, 1, 32);
    ctx.fillRect(30, 0, 1, 32);
  });

  // 3. Doorway Exit Mat (32x32)
  addTexture('int_doormat', 32, 32, (ctx) => {
    // Coir mat
    ctx.fillStyle = '#8c5e34';
    ctx.fillRect(2, 6, 28, 20);
    ctx.fillStyle = '#a87444';
    ctx.fillRect(4, 8, 24, 16);
    ctx.fillStyle = '#6b4522';
    ctx.strokeRect(4.5, 8.5, 23, 15);

    // Subtle downward exit chevron
    ctx.fillStyle = '#f2dec2';
    ctx.fillRect(12, 14, 8, 2);
    ctx.fillRect(14, 16, 4, 2);
    ctx.fillRect(15, 18, 2, 2);
  });

  // 4. Teacher's Podium / Lectern (32x32)
  addTexture('int_podium', 32, 32, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(5, 26, 22, 4);

    // Wooden base & body
    ctx.fillStyle = '#613b1f';
    ctx.fillRect(6, 12, 20, 16);
    ctx.fillStyle = '#80502c';
    ctx.fillRect(8, 14, 16, 12);

    // Slanted lectern top
    ctx.fillStyle = '#9e653a';
    ctx.fillRect(4, 6, 24, 8);
    ctx.fillStyle = '#b87a4b';
    ctx.fillRect(4, 6, 24, 2);

    // Lecture notes sheet on podium
    ctx.fillStyle = '#f7f4eb';
    ctx.fillRect(10, 8, 12, 5);
    ctx.fillStyle = '#5c728a';
    ctx.fillRect(12, 10, 8, 1);
  });

  // 5. Classroom Whiteboard (64x32)
  addTexture('int_whiteboard', 64, 32, (ctx) => {
    // Aluminum frame
    ctx.fillStyle = '#757d8a';
    ctx.fillRect(0, 0, 64, 32);
    ctx.fillStyle = '#9aa3b2';
    ctx.fillRect(1, 1, 62, 30);

    // Clean whiteboard surface
    ctx.fillStyle = '#f2f5f7';
    ctx.fillRect(3, 3, 58, 25);

    // Marker diagrams (blue & red dry-erase notes)
    ctx.fillStyle = '#2d68a8';
    ctx.fillRect(8, 7, 22, 1);
    ctx.fillRect(8, 11, 16, 1);
    ctx.fillRect(8, 16, 28, 1);

    ctx.fillStyle = '#b83b3b';
    ctx.strokeRect(41.5, 7.5, 14, 10);
    ctx.fillRect(44, 12, 9, 1);

    // Marker tray
    ctx.fillStyle = '#636a75';
    ctx.fillRect(3, 28, 58, 3);
    ctx.fillStyle = '#2d68a8';
    ctx.fillRect(20, 27, 5, 2);
    ctx.fillStyle = '#b83b3b';
    ctx.fillRect(28, 27, 5, 2);
  });

  // 6. Canteen Warm Checkered Floor Tile (32x32)
  addTexture('int_canteen_floor', 32, 32, (ctx) => {
    ctx.fillStyle = '#e3d5be';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillRect(16, 16, 16, 16);

    ctx.fillStyle = '#d4b494';
    ctx.fillRect(16, 0, 16, 16);
    ctx.fillRect(0, 16, 16, 16);

    // Soft grout seams
    ctx.fillStyle = '#bfa082';
    ctx.fillRect(0, 15, 32, 1);
    ctx.fillRect(15, 0, 1, 32);
  });

  // 7. Canteen Serving Counter Segment (32x32)
  addTexture('int_canteen_counter', 32, 32, (ctx) => {
    // Lower wooden counter front
    ctx.fillStyle = '#734729';
    ctx.fillRect(0, 14, 32, 18);
    ctx.fillStyle = '#59341b';
    ctx.fillRect(0, 29, 32, 3);
    ctx.fillRect(15, 14, 2, 15);

    // Stainless steel / granite counter top
    ctx.fillStyle = '#b8c0c9';
    ctx.fillRect(0, 2, 32, 12);
    ctx.fillStyle = '#d8e0e8';
    ctx.fillRect(0, 2, 32, 3);
    ctx.fillStyle = '#8b949e';
    ctx.fillRect(0, 13, 32, 2);
  });

  // 8. Canteen Glass Food Display Case (48x32)
  addTexture('int_food_display', 48, 32, (ctx) => {
    // Counter base
    ctx.fillStyle = '#734729';
    ctx.fillRect(0, 20, 48, 12);
    ctx.fillStyle = '#59341b';
    ctx.fillRect(0, 29, 48, 3);

    // Steel display frame
    ctx.fillStyle = '#6c7580';
    ctx.fillRect(2, 2, 44, 19);

    // Glass front interior
    ctx.fillStyle = '#c8e4ed';
    ctx.fillRect(4, 4, 40, 15);

    // Middle shelf
    ctx.fillStyle = '#8f9aa6';
    ctx.fillRect(4, 11, 40, 2);

    // Top shelf snacks: golden samosas & patties
    ctx.fillStyle = '#d98a2b';
    ctx.fillRect(7, 7, 5, 4);
    ctx.fillRect(14, 7, 5, 4);
    ctx.fillRect(21, 7, 5, 4);
    ctx.fillStyle = '#c76832';
    ctx.fillRect(30, 7, 10, 4);

    // Bottom shelf snacks: sandwiches, pastries & chilled drinks
    ctx.fillStyle = '#f2deb0';
    ctx.fillRect(7, 14, 6, 4);
    ctx.fillRect(15, 14, 6, 4);
    ctx.fillStyle = '#3b8c52';
    ctx.fillRect(27, 13, 3, 5);
    ctx.fillStyle = '#c73e3a';
    ctx.fillRect(32, 13, 3, 5);
    ctx.fillStyle = '#e5a823';
    ctx.fillRect(37, 13, 3, 5);

    // Diagonal glass glare highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillRect(6, 5, 3, 12);
    ctx.fillRect(24, 5, 2, 12);
  });

  // 9. Tea / Chai Urn & Cups Station (32x32)
  addTexture('int_chai_kettle', 32, 32, (ctx) => {
    // Counter base
    ctx.fillStyle = '#734729';
    ctx.fillRect(0, 14, 32, 18);
    ctx.fillStyle = '#b8c0c9';
    ctx.fillRect(0, 2, 32, 12);
    ctx.fillStyle = '#d8e0e8';
    ctx.fillRect(0, 2, 32, 3);

    // Steel chai urn / boiler
    ctx.fillStyle = '#8d99a6';
    ctx.fillRect(5, 1, 10, 11);
    ctx.fillStyle = '#dce4ed';
    ctx.fillRect(7, 2, 3, 9);
    ctx.fillStyle = '#383d45';
    ctx.fillRect(6, 0, 8, 2);
    // Tap spout
    ctx.fillStyle = '#24272c';
    ctx.fillRect(15, 7, 3, 2);

    // Stack of clay/paper tea cups
    ctx.fillStyle = '#c27a44';
    ctx.fillRect(21, 5, 6, 6);
    ctx.fillStyle = '#d99660';
    ctx.fillRect(22, 5, 4, 2);
  });

  // 10. Canteen Wall Menu Board (64x32)
  addTexture('int_menu_board', 64, 32, (ctx) => {
    ctx.fillStyle = '#5c371d';
    ctx.fillRect(0, 0, 64, 32);
    ctx.fillStyle = '#24292e';
    ctx.fillRect(2, 2, 60, 28);

    // Header stripe ("MENU")
    ctx.fillStyle = '#e59866';
    ctx.fillRect(20, 5, 24, 2);

    // Menu item rows & prices
    ctx.fillStyle = '#ebe4d6';
    [11, 16, 21, 25].forEach((ry) => {
      ctx.fillRect(6, ry, 20, 1);
      ctx.fillRect(36, ry, 18, 1);
    });
    ctx.fillStyle = '#f2c14e';
    [11, 16, 21, 25].forEach((ry) => {
      ctx.fillRect(28, ry, 4, 1);
      ctx.fillRect(56, ry, 4, 1);
    });
  });

  // 11. Indoor Canteen Dining Table & Chairs (48x32)
  addTexture('int_dining_table', 48, 32, (ctx) => {
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(4, 27, 40, 4);

    // Top chairs
    ctx.fillStyle = '#593822';
    ctx.fillRect(10, 2, 10, 6);
    ctx.fillRect(28, 2, 10, 6);
    ctx.fillStyle = '#784c2e';
    ctx.fillRect(11, 3, 8, 4);
    ctx.fillRect(29, 3, 8, 4);

    // Table top (clean laminated cafe table)
    ctx.fillStyle = '#c79b6b';
    ctx.fillRect(4, 8, 40, 16);
    ctx.fillStyle = '#dec097';
    ctx.fillRect(5, 9, 38, 12);
    ctx.fillStyle = '#8f6437';
    ctx.fillRect(4, 22, 40, 2);

    // Steel plates & tea cups on tabletop
    ctx.fillStyle = '#d4dce6';
    ctx.fillRect(11, 12, 6, 5);
    ctx.fillStyle = '#c27a44';
    ctx.fillRect(32, 13, 3, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(22, 14, 4, 3);

    // Bottom chairs
    ctx.fillStyle = '#593822';
    ctx.fillRect(10, 24, 10, 6);
    ctx.fillRect(28, 24, 10, 6);
    ctx.fillStyle = '#784c2e';
    ctx.fillRect(11, 25, 8, 4);
    ctx.fillRect(29, 25, 8, 4);
  });

  // 12. Stainless-Steel Campus Water Cooler (32x40)
  addTexture('int_water_cooler', 32, 40, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(5, 35, 22, 4);

    // Steel cabinet
    ctx.fillStyle = '#85909e';
    ctx.fillRect(6, 6, 20, 30);
    ctx.fillStyle = '#b4c0cf';
    ctx.fillRect(8, 8, 14, 26);
    ctx.fillStyle = '#dce6f2';
    ctx.fillRect(9, 8, 4, 26);

    // Tap recess & blue drip basin
    ctx.fillStyle = '#38404a';
    ctx.fillRect(10, 18, 12, 8);
    ctx.fillStyle = '#58a4b0';
    ctx.fillRect(11, 24, 10, 2);
    // Two chrome taps
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(12, 19, 2, 3);
    ctx.fillRect(18, 19, 2, 3);
  });

  // 13. Hostel Single Bed (Rocky's Room) (36x52)
  addTexture('int_hostel_bed', 36, 52, (ctx) => {
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(3, 47, 30, 4);

    // Wooden bed headboard & frame
    ctx.fillStyle = '#5c371d';
    ctx.fillRect(2, 2, 32, 46);
    ctx.fillStyle = '#7d4d29';
    ctx.fillRect(4, 4, 28, 6);

    // Mattress & white sheet
    ctx.fillStyle = '#ebe4d6';
    ctx.fillRect(4, 10, 28, 34);

    // Pillow
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(7, 11, 22, 8);
    ctx.fillStyle = '#d4dce6';
    ctx.fillRect(7, 17, 22, 2);

    // Cozy olive-slate hostel blanket
    ctx.fillStyle = '#335240';
    ctx.fillRect(4, 22, 28, 22);
    ctx.fillStyle = '#436b54';
    ctx.fillRect(4, 22, 28, 4);
    ctx.fillStyle = '#253d2f';
    ctx.fillRect(4, 34, 28, 2);
    ctx.fillRect(4, 42, 28, 2);

    // Footboard trim
    ctx.fillStyle = '#5c371d';
    ctx.fillRect(2, 44, 32, 4);
  });

  // 14. Rocky's Study Desk, Lamp, Books & Chair (48x36)
  addTexture('int_study_desk', 48, 36, (ctx) => {
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(4, 29, 40, 4);

    // Desk tabletop
    ctx.fillStyle = '#8c5e34';
    ctx.fillRect(2, 6, 44, 18);
    ctx.fillStyle = '#a87444';
    ctx.fillRect(3, 7, 42, 13);
    ctx.fillStyle = '#633e1f';
    ctx.fillRect(2, 22, 44, 2);

    // Desk legs & side drawer unit
    ctx.fillStyle = '#5c371d';
    ctx.fillRect(4, 24, 4, 7);
    ctx.fillRect(32, 24, 12, 7);
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(37, 26, 3, 1);

    // Study lamp (left corner)
    ctx.fillStyle = '#2c323d';
    ctx.fillRect(6, 13, 5, 3);
    ctx.fillRect(8, 8, 2, 5);
    ctx.fillStyle = '#e5be53';
    ctx.fillRect(5, 5, 8, 4);

    // Open notebook & pen (center)
    ctx.fillStyle = '#f7f4eb';
    ctx.fillRect(17, 10, 11, 8);
    ctx.fillStyle = '#4c7aa8';
    ctx.fillRect(22, 10, 1, 8);
    ctx.fillStyle = '#757d8a';
    ctx.fillRect(19, 12, 3, 1);
    ctx.fillRect(24, 14, 3, 1);

    // Stacked engineering textbooks (right)
    ctx.fillStyle = '#ad362b';
    ctx.fillRect(33, 9, 9, 5);
    ctx.fillStyle = '#2c598a';
    ctx.fillRect(34, 11, 8, 5);
    ctx.fillStyle = '#e8e2d5';
    ctx.fillRect(34, 14, 8, 1);

    // Wooden study chair tucked in front
    ctx.fillStyle = '#633e1f';
    ctx.fillRect(17, 24, 12, 9);
    ctx.fillStyle = '#85552d';
    ctx.fillRect(18, 25, 10, 5);
    ctx.fillStyle = '#472b14';
    ctx.fillRect(17, 30, 12, 3);
  });

  // 15. Hostel Almirah / Wardrobe (36x48)
  addTexture('int_wardrobe', 36, 48, (ctx) => {
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(3, 44, 30, 4);

    // Tall wooden / steel hostel wardrobe casing
    ctx.fillStyle = '#523420';
    ctx.fillRect(2, 2, 32, 43);
    ctx.fillStyle = '#784c2e';
    ctx.fillRect(4, 4, 28, 39);

    // Double doors seam
    ctx.fillStyle = '#3d2515';
    ctx.fillRect(17, 4, 2, 39);

    // Left door vertical mirror inset
    ctx.fillStyle = '#523420';
    ctx.fillRect(6, 7, 9, 24);
    ctx.fillStyle = '#a8d4e6';
    ctx.fillRect(7, 8, 7, 22);
    ctx.fillStyle = '#e6f7ff';
    ctx.fillRect(8, 10, 2, 14);

    // Right door wooden panel
    ctx.fillStyle = '#694025';
    ctx.fillRect(21, 8, 9, 28);

    // Brass handles
    ctx.fillStyle = '#e5be53';
    ctx.fillRect(15, 22, 2, 5);
    ctx.fillRect(19, 22, 2, 5);

    // Bottom feet
    ctx.fillStyle = '#3d2515';
    ctx.fillRect(4, 43, 4, 3);
    ctx.fillRect(28, 43, 4, 3);
  });

  // 16. Cozy Woven Hostel Floor Rug (64x40)
  addTexture('int_hostel_rug', 64, 40, (ctx) => {
    ctx.fillStyle = '#7a3b34';
    ctx.fillRect(2, 2, 60, 36);
    ctx.fillStyle = '#d4b483';
    ctx.strokeRect(5.5, 5.5, 53, 29);
    ctx.fillStyle = '#994c42';
    ctx.fillRect(8, 8, 48, 24);
    // Subtle geometric center diamond
    ctx.fillStyle = '#e6d5b8';
    ctx.fillRect(28, 16, 8, 8);
    ctx.fillStyle = '#335240';
    ctx.fillRect(30, 18, 4, 4);
  });

  // 17. Wall Poster / Pinboard Decoration (24x24)
  addTexture('int_wall_poster', 24, 24, (ctx) => {
    ctx.fillStyle = '#3b3532';
    ctx.fillRect(2, 2, 20, 18);
    ctx.fillStyle = '#2d4b6e';
    ctx.fillRect(4, 4, 16, 14);
    // Stylized mountain/starlight graphic
    ctx.fillStyle = '#e5be53';
    ctx.fillRect(14, 6, 3, 3);
    ctx.fillStyle = '#4e7552';
    ctx.fillRect(4, 13, 16, 5);
    ctx.fillStyle = '#68996c';
    ctx.fillRect(6, 11, 8, 4);
  });

  // 18. Potted Indoor Plant (24x32)
  addTexture('int_potted_plant', 24, 32, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(6, 27, 12, 3);

    // Terracotta pot
    ctx.fillStyle = '#a85334';
    ctx.fillRect(7, 18, 10, 10);
    ctx.fillStyle = '#c46845';
    ctx.fillRect(6, 16, 12, 3);

    // Lush green indoor leaves
    ctx.fillStyle = '#2f6b24';
    ctx.fillRect(5, 8, 14, 9);
    ctx.fillStyle = '#4a9436';
    ctx.fillRect(7, 5, 10, 10);
    ctx.fillStyle = '#6cb854';
    ctx.fillRect(9, 4, 6, 6);
  });
}

/**
 * Generates 6 lightweight pixel-art background student spritesheets
 * (bg_student_f1..f3, bg_student_m1..m3), each 128x32 (4 directional frames:
 * 0: down, 1: left, 2: right, 3: up).
 * Uses softer muted student palettes so Rocky and Anya always stand out clearly.
 */
export function generateBackgroundStudentTextures(scene) {
  const variants = [
    { key: 'bg_student_f1', longHair: true, skin: '#e8c1a0', hair: '#231c1b', shirt: '#4d6b8a', pants: '#363b4d' },
    { key: 'bg_student_f2', longHair: true, skin: '#f2ccb0', hair: '#2b201c', shirt: '#8a5667', pants: '#3d3942' },
    { key: 'bg_student_f3', longHair: true, skin: '#d6a47e', hair: '#1d1b20', shirt: '#567864', pants: '#383d45' },
    { key: 'bg_student_m1', longHair: false, skin: '#c9936b', hair: '#1a191f', shirt: '#5b6782', pants: '#2f323d' },
    { key: 'bg_student_m2', longHair: false, skin: '#ba835c', hair: '#211c1a', shirt: '#7d6c4d', pants: '#32353d' },
    { key: 'bg_student_m3', longHair: false, skin: '#d8a67e', hair: '#1c1b21', shirt: '#4f7378', pants: '#2d313b' },
  ];

  const dirs = ['down', 'left', 'right', 'up'];

  variants.forEach((v) => {
    const { canvas, ctx } = createPixelCanvas(128, 32);

    dirs.forEach((dir, idx) => {
      const ox = idx * 32;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(ox + 10, 28, 12, 3);

      if (dir === 'down') {
        if (v.longHair) {
          ctx.fillStyle = v.hair;
          ctx.fillRect(ox + 10, 6, 12, 13);
        }
        // Head & face
        ctx.fillStyle = v.skin;
        ctx.fillRect(ox + 11, 7, 10, 7);
        // Hair cap
        ctx.fillStyle = v.hair;
        ctx.fillRect(ox + 10, 5, 12, 3);
        // Eyes
        ctx.fillStyle = '#1d1924';
        ctx.fillRect(ox + 13, 10, 2, 2);
        ctx.fillRect(ox + 17, 10, 2, 2);
        // Torso
        ctx.fillStyle = v.shirt;
        ctx.fillRect(ox + 10, 14, 12, 8);
        ctx.fillStyle = v.skin;
        ctx.fillRect(ox + 9, 19, 2, 3);
        ctx.fillRect(ox + 21, 19, 2, 3);
        // Pants & shoes
        ctx.fillStyle = v.pants;
        ctx.fillRect(ox + 11, 22, 4, 6);
        ctx.fillRect(ox + 17, 22, 4, 6);
        ctx.fillStyle = '#241f1c';
        ctx.fillRect(ox + 11, 28, 4, 2);
        ctx.fillRect(ox + 17, 28, 4, 2);
      } else if (dir === 'up') {
        // Hair back
        ctx.fillStyle = v.hair;
        ctx.fillRect(ox + 10, 5, 12, v.longHair ? 14 : 9);
        // Torso
        ctx.fillStyle = v.shirt;
        ctx.fillRect(ox + 10, 14, 12, 8);
        if (v.longHair) {
          ctx.fillStyle = v.hair;
          ctx.fillRect(ox + 11, 14, 10, 5);
        }
        // Pants & shoes
        ctx.fillStyle = v.pants;
        ctx.fillRect(ox + 11, 22, 4, 6);
        ctx.fillRect(ox + 17, 22, 4, 6);
        ctx.fillStyle = '#241f1c';
        ctx.fillRect(ox + 11, 28, 4, 2);
        ctx.fillRect(ox + 17, 28, 4, 2);
      } else {
        // Side profile (left or right)
        const facingLeft = dir === 'left';
        ctx.fillStyle = v.hair;
        ctx.fillRect(ox + 11, 5, 10, v.longHair ? 13 : 8);
        ctx.fillStyle = v.skin;
        ctx.fillRect(ox + (facingLeft ? 10 : 14), 7, 8, 7);
        ctx.fillStyle = '#1d1924';
        ctx.fillRect(ox + (facingLeft ? 12 : 18), 10, 2, 2);
        // Torso
        ctx.fillStyle = v.shirt;
        ctx.fillRect(ox + 11, 14, 10, 8);
        // Pants & shoes
        ctx.fillStyle = v.pants;
        ctx.fillRect(ox + 12, 22, 8, 6);
        ctx.fillStyle = '#241f1c';
        ctx.fillRect(ox + 12, 28, 8, 2);
      }
    });

    if (scene.textures.exists(v.key)) {
      scene.textures.remove(v.key);
    }
    scene.textures.addSpriteSheet(v.key, canvas, {
      frameWidth: 32,
      frameHeight: 32,
    });
  });
}

/**
 * Generates respectful, peaceful pixel-art environment textures for
 * Hanuman Vatika (Chapter 4 — First Date during Hanuman Puja).
 */
export function generateHanumanVatikaAssets(scene) {
  const addTexture = (key, w, h, drawFn) => {
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }
    const { canvas, ctx } = createPixelCanvas(w, h);
    drawFn(ctx, w, h);
    scene.textures.addCanvas(key, canvas);
  };

  // 1. Warm Sandstone Garden Path Tile (32x32)
  addTexture('hv_tile_stone', 32, 32, (ctx) => {
    ctx.fillStyle = '#d9c29e';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#c4aa82';
    ctx.fillRect(0, 15, 32, 1);
    ctx.fillRect(15, 0, 1, 15);
    ctx.fillRect(7, 16, 1, 16);
    ctx.fillRect(24, 16, 1, 16);
    ctx.fillStyle = '#e5d3b5';
    ctx.fillRect(2, 2, 11, 2);
    ctx.fillRect(17, 2, 12, 2);
    ctx.fillRect(9, 18, 13, 2);
  });

  // 2. Peaceful Garden Lawn Grass Tile (32x32)
  addTexture('hv_tile_grass', 32, 32, (ctx) => {
    ctx.fillStyle = '#477d34';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#56913f';
    [[4, 7], [14, 4], [24, 10], [8, 22], [20, 25], [28, 19]].forEach(([x, y]) => {
      ctx.fillRect(x, y, 2, 2);
      ctx.fillRect(x + 1, y - 1, 1, 2);
    });
    ctx.fillStyle = '#3b6b2b';
    [[11, 15], [22, 16], [5, 28]].forEach(([x, y]) => {
      ctx.fillRect(x, y, 2, 1);
    });
  });

  // 3. Temple Garden Sandstone Boundary Wall (32x32)
  addTexture('hv_wall_stone', 32, 32, (ctx) => {
    ctx.fillStyle = '#b57b52';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#d49a6a';
    ctx.fillRect(0, 0, 32, 7);
    ctx.fillStyle = '#e6b88a';
    ctx.fillRect(0, 0, 32, 2);
    ctx.fillStyle = '#8c5a38';
    ctx.fillRect(0, 16, 32, 1);
    ctx.fillRect(0, 27, 32, 5);
    ctx.fillRect(16, 8, 1, 8);
    ctx.fillRect(8, 17, 1, 10);
    ctx.fillRect(24, 17, 1, 10);
  });

  // 4. Respectful Saffron & Sandstone Entrance Arch (96x48)
  addTexture('hv_toran_arch', 96, 48, (ctx) => {
    // Pillars
    ctx.fillStyle = '#c4834b';
    ctx.fillRect(4, 10, 14, 38);
    ctx.fillRect(78, 10, 14, 38);
    ctx.fillStyle = '#e3a668';
    ctx.fillRect(6, 12, 4, 34);
    ctx.fillRect(80, 12, 4, 34);
    // Top saffron arch beam
    ctx.fillStyle = '#d96b27';
    ctx.fillRect(2, 4, 92, 12);
    ctx.fillStyle = '#f29c38';
    ctx.fillRect(6, 6, 84, 4);
    // Marigold toran garland hanging softly
    for (let x = 20; x <= 74; x += 6) {
      const dip = Math.round(Math.sin(((x - 20) / 54) * Math.PI) * 5);
      ctx.fillStyle = '#f29f05';
      ctx.fillRect(x, 16 + dip, 4, 4);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(x + 1, 17 + dip, 2, 2);
    }
  });

  // 5. Respectful Hanuman Puja Shrine Pavilion / Mandap (128x96)
  addTexture('hv_shrine_pavilion', 128, 96, (ctx) => {
    // Ground shadow & sandstone plinth
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(6, 86, 116, 8);
    ctx.fillStyle = '#d6bc96';
    ctx.fillRect(8, 72, 112, 18);
    ctx.fillStyle = '#b89a72';
    ctx.fillRect(8, 86, 112, 4);
    // Steps centered
    ctx.fillStyle = '#e5cfa9';
    ctx.fillRect(46, 82, 36, 10);
    ctx.fillStyle = '#c4ab84';
    ctx.fillRect(46, 86, 36, 2);

    // Inner peaceful shrine sanctuary recess
    ctx.fillStyle = '#472a20';
    ctx.fillRect(26, 40, 76, 36);
    // Warm golden inner diya glow
    ctx.fillStyle = '#733e24';
    ctx.fillRect(36, 44, 56, 30);
    ctx.fillStyle = '#d97a2b';
    ctx.fillRect(54, 48, 20, 22);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(58, 52, 12, 12);

    // Carved sandstone pillars
    [16, 34, 86, 104].forEach((px) => {
      ctx.fillStyle = '#d99e62';
      ctx.fillRect(px, 38, 8, 38);
      ctx.fillStyle = '#f0bc82';
      ctx.fillRect(px + 1, 38, 2, 36);
    });

    // Tiered saffron-ochre traditional shikhara roof
    ctx.fillStyle = '#c4511d';
    ctx.fillRect(10, 26, 108, 14);
    ctx.fillStyle = '#df6c27';
    ctx.fillRect(22, 16, 84, 12);
    ctx.fillStyle = '#eb8834';
    ctx.fillRect(36, 8, 56, 10);
    ctx.fillStyle = '#f5b041';
    ctx.fillRect(50, 3, 28, 6);
    // Brass kalash spire finial & small saffron flag
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(62, 0, 4, 4);
    ctx.fillStyle = '#e85d04';
    ctx.fillRect(66, 1, 10, 4);
    ctx.fillRect(66, 2, 13, 2);

    // Hanging brass temple bell & marigold garland along eaves
    for (let x = 18; x <= 106; x += 8) {
      ctx.fillStyle = '#f59f00';
      ctx.fillRect(x, 38, 4, 3);
    }
    ctx.fillStyle = '#e5be53';
    ctx.fillRect(62, 40, 4, 6);
    ctx.fillRect(60, 45, 8, 3);
  });

  // 6. Smaller Puja Mandap / Offering Pavilion (64x56)
  addTexture('hv_puja_mandap', 64, 56, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(4, 48, 56, 6);
    ctx.fillStyle = '#d9c29e';
    ctx.fillRect(6, 38, 52, 12);
    // Pillars
    ctx.fillStyle = '#cc8b52';
    ctx.fillRect(10, 18, 6, 22);
    ctx.fillRect(48, 18, 6, 22);
    // Offering table & diyas inside
    ctx.fillStyle = '#9c6639';
    ctx.fillRect(20, 28, 24, 10);
    ctx.fillStyle = '#f59f00';
    ctx.fillRect(24, 26, 4, 3);
    ctx.fillRect(36, 26, 4, 3);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(25, 24, 2, 2);
    ctx.fillRect(37, 24, 2, 2);
    // Warm roof canopy
    ctx.fillStyle = '#c4511d';
    ctx.fillRect(4, 10, 56, 10);
    ctx.fillStyle = '#eb8834';
    ctx.fillRect(12, 4, 40, 7);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(30, 1, 4, 4);
  });

  // 7. Brass Diya Oil Lamp Stand (20x28)
  addTexture('hv_diya_stand', 20, 28, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(5, 24, 10, 3);
    ctx.fillStyle = '#b0822c';
    ctx.fillRect(6, 22, 8, 3);
    ctx.fillRect(9, 10, 2, 13);
    ctx.fillStyle = '#d9a93f';
    ctx.fillRect(5, 9, 10, 3);
    // Warm glowing flame
    ctx.fillStyle = '#ff922b';
    ctx.fillRect(8, 4, 4, 5);
    ctx.fillStyle = '#fff3bf';
    ctx.fillRect(9, 5, 2, 3);
  });

  // 8. Marigold & Hibiscus Flower Bed (48x24)
  addTexture('hv_marigold_bed', 48, 24, (ctx) => {
    ctx.fillStyle = '#73533b';
    ctx.fillRect(0, 2, 48, 20);
    ctx.fillStyle = '#366927';
    ctx.fillRect(2, 4, 44, 16);
    ctx.fillStyle = '#4d8a36';
    ctx.fillRect(4, 6, 40, 12);
    const blooms = [
      [7, 7, '#f59f00'], [14, 12, '#ff922b'], [21, 8, '#ffd43b'],
      [28, 13, '#e85d04'], [35, 8, '#f59f00'], [40, 12, '#ffd43b'],
      [10, 14, '#e05353'], [32, 6, '#e05353'],
    ];
    blooms.forEach(([x, y, col]) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 4, 4);
      ctx.fillStyle = '#fff3bf';
      ctx.fillRect(x + 1, y + 1, 2, 2);
    });
  });

  // 9. Serene Lotus Pond (80x56)
  addTexture('hv_lotus_pond', 80, 56, (ctx) => {
    // Sandstone rim
    ctx.fillStyle = '#c4ab84';
    ctx.fillRect(0, 0, 80, 56);
    ctx.fillStyle = '#e0cca8';
    ctx.fillRect(2, 2, 76, 52);
    // Calm water
    ctx.fillStyle = '#2d6a87';
    ctx.fillRect(6, 6, 68, 44);
    ctx.fillStyle = '#3b82a3';
    ctx.fillRect(10, 10, 60, 36);
    // Gentle ripples
    ctx.fillStyle = '#6fb3cf';
    ctx.fillRect(16, 16, 14, 1);
    ctx.fillRect(48, 36, 16, 1);
    // Lily pads & pink lotus blossoms
    const lotuses = [[22, 24], [54, 20], [38, 36]];
    lotuses.forEach(([lx, ly]) => {
      ctx.fillStyle = '#3b8542';
      ctx.fillRect(lx - 4, ly - 2, 10, 7);
      ctx.fillStyle = '#f28db2';
      ctx.fillRect(lx - 1, ly - 3, 5, 4);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(lx + 1, ly - 2, 2, 2);
    });
  });

  // 10. Peaceful Stone Garden Bench (48x24)
  addTexture('hv_stone_bench', 48, 24, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(4, 18, 40, 4);
    ctx.fillStyle = '#a89984';
    ctx.fillRect(8, 12, 6, 8);
    ctx.fillRect(34, 12, 6, 8);
    ctx.fillStyle = '#d9ccb8';
    ctx.fillRect(3, 6, 42, 8);
    ctx.fillStyle = '#ebe0cf';
    ctx.fillRect(5, 7, 38, 3);
  });

  // 11. Sacred Shade Tree (56x64)
  addTexture('hv_sacred_tree', 56, 64, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(10, 54, 36, 7);
    // Sandstone tree platform base
    ctx.fillStyle = '#c4ab84';
    ctx.fillRect(16, 46, 24, 11);
    ctx.fillStyle = '#e0cca8';
    ctx.fillRect(18, 46, 20, 4);
    // Trunk
    ctx.fillStyle = '#69462d';
    ctx.fillRect(23, 30, 10, 20);
    ctx.fillStyle = '#855a3b';
    ctx.fillRect(25, 30, 3, 18);
    // Full serene green canopy
    ctx.fillStyle = '#285921';
    ctx.fillRect(8, 14, 40, 22);
    ctx.fillStyle = '#38752c';
    ctx.fillRect(12, 6, 32, 24);
    ctx.fillStyle = '#4f943e';
    ctx.fillRect(16, 9, 22, 14);
    ctx.fillStyle = '#6db356';
    ctx.fillRect(20, 11, 12, 6);
  });
}

/**
 * Procedural pixel-art assets for Milestone 15: Plutone Mall Date (Moana 2 & Food Court).
 * Generates polished floor tiles, modern wall facades, cinema marquee, ocean adventure poster,
 * cinema auditorium doors, ticket counter, concession stand, food court stalls, tables, booths,
 * indoor planters, benches, digital directory kiosk, and entrance doors.
 *
 * @param {Phaser.Scene} scene
 */
export function generatePlutoneMallAssets(scene) {
  if (!scene || !scene.textures) return;

  const addTexture = (key, width, height, drawFn) => {
    if (scene.textures.exists(key)) return;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx);
    scene.textures.addCanvas(key, canvas);
  };

  // 1. Polished Mall Marble Floor (32x32)
  addTexture('pm_floor_tile', 32, 32, (ctx) => {
    ctx.fillStyle = '#f3ede2';
    ctx.fillRect(0, 0, 32, 32);
    // Subtle marble grain
    ctx.fillStyle = '#eae2d3';
    ctx.fillRect(4, 8, 12, 1);
    ctx.fillRect(18, 20, 10, 1);
    ctx.fillRect(8, 24, 6, 1);
    // Polished light reflection sheen
    ctx.fillStyle = '#faf7f2';
    ctx.fillRect(2, 2, 28, 2);
    ctx.fillRect(2, 4, 14, 2);
    // Fine tile grout line
    ctx.fillStyle = '#dcd3c1';
    ctx.fillRect(31, 0, 1, 32);
    ctx.fillRect(0, 31, 32, 1);
  });

  // 2. Decorative Pattern / Border Floor Tile (32x32)
  addTexture('pm_floor_pattern', 32, 32, (ctx) => {
    ctx.fillStyle = '#f3ede2';
    ctx.fillRect(0, 0, 32, 32);
    // Terracotta-gold inlaid geometric diamond motif
    ctx.fillStyle = '#b8895b';
    ctx.fillRect(14, 2, 4, 4);
    ctx.fillRect(10, 6, 12, 4);
    ctx.fillRect(6, 10, 20, 12);
    ctx.fillRect(10, 22, 12, 4);
    ctx.fillRect(14, 26, 4, 4);

    ctx.fillStyle = '#e6c280';
    ctx.fillRect(14, 6, 4, 4);
    ctx.fillRect(10, 10, 12, 12);
    ctx.fillRect(14, 22, 4, 4);

    ctx.fillStyle = '#8f572a';
    ctx.fillRect(14, 14, 4, 4);

    // Grout lines
    ctx.fillStyle = '#dcd3c1';
    ctx.fillRect(31, 0, 1, 32);
    ctx.fillRect(0, 31, 32, 1);
  });

  // 3. Modern Mall Storefront Wall / Header (32x32)
  addTexture('pm_wall_mall', 32, 32, (ctx) => {
    // Top dark fascia cornice
    ctx.fillStyle = '#212529';
    ctx.fillRect(0, 0, 32, 6);
    // Warm brass accent strip
    ctx.fillStyle = '#d4a373';
    ctx.fillRect(0, 6, 32, 2);
    // Architectural slate wall body
    ctx.fillStyle = '#343a40';
    ctx.fillRect(0, 8, 32, 20);
    // Vertical panel shadow seams
    ctx.fillStyle = '#2b3035';
    ctx.fillRect(15, 8, 2, 20);
    // Lower baseboard
    ctx.fillStyle = '#1c1f23';
    ctx.fillRect(0, 28, 32, 4);
  });

  // 4. Glass Balustrade / Atrium Railing (32x32)
  addTexture('pm_glass_railing', 32, 32, (ctx) => {
    // Brushed stainless steel handrail
    ctx.fillStyle = '#ced4da';
    ctx.fillRect(0, 0, 32, 4);
    ctx.fillStyle = '#e9ecef';
    ctx.fillRect(0, 0, 32, 1);
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(0, 3, 32, 1);

    // Translucent light blue tempered glass
    ctx.fillStyle = 'rgba(168, 218, 220, 0.45)';
    ctx.fillRect(2, 4, 28, 24);

    // Diagonal glass reflections
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fillRect(6, 6, 2, 14);
    ctx.fillRect(8, 8, 2, 14);
    ctx.fillRect(20, 10, 2, 12);

    // Steel mounting posts
    ctx.fillStyle = '#8d99ae';
    ctx.fillRect(0, 4, 2, 26);
    ctx.fillRect(30, 4, 2, 26);
    ctx.fillStyle = '#6c757d';
    ctx.fillRect(0, 28, 32, 4);
  });

  // 5. Mall Sign Banner ("PLUTONE MALL") (96x32)
  addTexture('pm_mall_sign', 96, 32, (ctx) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(2, 28, 92, 4);
    // Backing plaque
    ctx.fillStyle = '#1a1a24';
    ctx.fillRect(2, 2, 92, 26);
    // Gold frame
    ctx.strokeStyle = '#d4a373';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, 88, 22);

    // Soft warm LED glow backing
    ctx.fillStyle = 'rgba(255, 214, 10, 0.2)';
    ctx.fillRect(8, 7, 80, 16);

    // Pixel lettering for "PLUTONE MALL"
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PLUTONE MALL', 48, 16);
  });

  // 6. Cinema Marquee Sign ("PLUTONE CINEMAS") (96x32)
  addTexture('pm_cinema_marquee', 96, 32, (ctx) => {
    // Maroon cinema fascia
    ctx.fillStyle = '#4a0e17';
    ctx.fillRect(2, 2, 92, 26);
    ctx.fillStyle = '#781d28';
    ctx.fillRect(4, 4, 88, 22);

    // Glowing marquee bulbs around perimeter
    for (let x = 6; x <= 90; x += 6) {
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(x, 4, 2, 2);
      ctx.fillRect(x, 24, 2, 2);
    }
    for (let y = 6; y <= 22; y += 4) {
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(4, y, 2, 2);
      ctx.fillRect(90, y, 2, 2);
    }

    // "CINEMAS" banner
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PLUTONE CINEMA', 48, 15);
  });

  // 7. Ocean Adventure Poster (Moana 2 Tribute) (28x40)
  // Original stylized artwork of an ocean voyaging adventure: starry night sky,
  // glowing island peaks, and silhouetted voyaging canoe over turquoise waves.
  addTexture('pm_poster_ocean', 28, 40, (ctx) => {
    // Outer frame
    ctx.fillStyle = '#212529';
    ctx.fillRect(0, 0, 28, 40);
    ctx.fillStyle = '#d4a373';
    ctx.fillRect(1, 1, 26, 38);

    // Poster background: twilight ocean sky
    ctx.fillStyle = '#0b1d3a';
    ctx.fillRect(2, 2, 24, 20);
    ctx.fillStyle = '#10375c';
    ctx.fillRect(2, 14, 24, 8);

    // Stars in night sky
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(6, 4, 1, 1);
    ctx.fillRect(14, 3, 1, 1);
    ctx.fillRect(20, 5, 1, 1);
    ctx.fillRect(9, 8, 1, 1);
    ctx.fillRect(22, 10, 1, 1);

    // Distant tropical island peaks
    ctx.fillStyle = '#1b4332';
    ctx.fillRect(16, 15, 8, 5);
    ctx.fillRect(18, 12, 4, 4);
    ctx.fillRect(19, 10, 2, 2);

    // Glowing turquoise ocean waves
    ctx.fillStyle = '#0077b6';
    ctx.fillRect(2, 20, 24, 12);
    ctx.fillStyle = '#48cae4';
    ctx.fillRect(2, 22, 14, 2);
    ctx.fillRect(12, 26, 12, 2);
    ctx.fillStyle = '#90e0ef';
    ctx.fillRect(4, 23, 6, 1);

    // Voyaging sailboat silhouette
    ctx.fillStyle = '#f4a261'; // warm claw sail
    ctx.fillRect(8, 14, 4, 6);
    ctx.fillRect(9, 11, 2, 3);
    ctx.fillStyle = '#2b1b17'; // hull
    ctx.fillRect(6, 20, 8, 2);

    // Lower movie title banner
    ctx.fillStyle = '#091e3a';
    ctx.fillRect(2, 32, 24, 7);
    ctx.fillStyle = '#f4a261';
    ctx.fillRect(5, 34, 18, 2);
    ctx.fillStyle = '#e76f51';
    ctx.fillRect(7, 36, 14, 1);
  });

  // 8. General Animation / Adventure Poster (28x40)
  addTexture('pm_poster_adventure', 28, 40, (ctx) => {
    ctx.fillStyle = '#212529';
    ctx.fillRect(0, 0, 28, 40);
    ctx.fillStyle = '#ced4da';
    ctx.fillRect(1, 1, 26, 38);

    // Sunset gradient sky
    ctx.fillStyle = '#5a189a';
    ctx.fillRect(2, 2, 24, 10);
    ctx.fillStyle = '#e0aaff';
    ctx.fillRect(2, 12, 24, 8);
    ctx.fillStyle = '#ff9e00';
    ctx.fillRect(2, 18, 24, 8);

    // Mountains silhouette
    ctx.fillStyle = '#240046';
    ctx.fillRect(4, 16, 10, 8);
    ctx.fillRect(12, 14, 12, 10);

    // Title banner
    ctx.fillStyle = '#10002b';
    ctx.fillRect(2, 31, 24, 8);
    ctx.fillStyle = '#ffb703';
    ctx.fillRect(6, 34, 16, 2);
  });

  // 9. Cinema Auditorium Double Doors ("Auditorium 3") (48x44)
  addTexture('pm_cinema_doors', 48, 44, (ctx) => {
    // Dark door frame
    ctx.fillStyle = '#212529';
    ctx.fillRect(0, 0, 48, 44);

    // Top transom with Auditorium 3 illuminated sign
    ctx.fillStyle = '#0f141c';
    ctx.fillRect(4, 3, 40, 8);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(8, 6, 32, 2); // sign text glow

    // Padded maroon acoustic double doors
    ctx.fillStyle = '#4a0e17';
    ctx.fillRect(3, 13, 20, 30);
    ctx.fillRect(25, 13, 20, 30);

    // Quilted panel accents
    ctx.fillStyle = '#671d2b';
    ctx.fillRect(5, 16, 16, 12);
    ctx.fillRect(5, 30, 16, 11);
    ctx.fillRect(27, 16, 16, 12);
    ctx.fillRect(27, 30, 16, 11);

    // Brass push bars
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(19, 25, 2, 10);
    ctx.fillRect(27, 25, 2, 10);
  });

  // 10. Cinema Box Office / Ticket Counter (56x36)
  addTexture('pm_box_office', 56, 36, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(2, 32, 52, 4);

    // Base counter in dark wood
    ctx.fillStyle = '#2b1b17';
    ctx.fillRect(4, 14, 48, 19);
    // Granite countertop
    ctx.fillStyle = '#495057';
    ctx.fillRect(2, 12, 52, 3);

    // Ticket counter windows with glass & brass frames
    ctx.fillStyle = 'rgba(168, 218, 220, 0.4)';
    ctx.fillRect(8, 2, 18, 10);
    ctx.fillRect(30, 2, 18, 10);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 2, 18, 10);
    ctx.strokeRect(30, 2, 18, 10);

    // Ticket terminal & cash register
    ctx.fillStyle = '#212529';
    ctx.fillRect(12, 8, 6, 5);
    ctx.fillRect(34, 8, 6, 5);

    // Soft illuminated lower base strip
    ctx.fillStyle = '#f9c74f';
    ctx.fillRect(6, 31, 44, 2);
  });

  // 11. Cinema Concession Stand (Popcorn & Snacks) (56x36)
  addTexture('pm_concession_stand', 56, 36, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(2, 32, 52, 4);

    // Counter body
    ctx.fillStyle = '#343a40';
    ctx.fillRect(4, 14, 48, 19);
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(2, 12, 52, 3);

    // Popcorn machine (left)
    ctx.fillStyle = '#c1121f';
    ctx.fillRect(6, 2, 18, 11);
    ctx.fillStyle = '#fdf0d5';
    ctx.fillRect(8, 4, 14, 8);
    // Golden popcorn inside
    ctx.fillStyle = '#f4a261';
    ctx.fillRect(9, 6, 12, 5);
    ctx.fillStyle = '#ffe6a7';
    ctx.fillRect(10, 5, 8, 3);

    // Soda dispenser (right)
    ctx.fillStyle = '#495057';
    ctx.fillRect(34, 3, 16, 10);
    ctx.fillStyle = '#e63946';
    ctx.fillRect(36, 7, 3, 3);
    ctx.fillStyle = '#0077b6';
    ctx.fillRect(41, 7, 3, 3);
    ctx.fillStyle = '#2a9d8f';
    ctx.fillRect(45, 7, 3, 3);
  });

  // 12. Food Court Counter 1: "Tasty Bites" (64x36)
  addTexture('pm_food_counter_1', 64, 36, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(2, 32, 60, 4);

    // Warm timber counter front
    ctx.fillStyle = '#7f4f24';
    ctx.fillRect(4, 14, 56, 19);
    ctx.fillStyle = '#936639';
    for (let x = 8; x <= 56; x += 8) {
      ctx.fillRect(x, 15, 1, 17);
    }
    // Stainless steel counter top & tray guide
    ctx.fillStyle = '#ced4da';
    ctx.fillRect(2, 12, 60, 3);
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(2, 15, 60, 1);

    // Overhead illuminated menu board
    ctx.fillStyle = '#14213d';
    ctx.fillRect(6, 1, 52, 10);
    ctx.fillStyle = '#fca311';
    ctx.fillRect(10, 3, 20, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, 6, 32, 1);
    ctx.fillRect(10, 8, 24, 1);

    // Hot steam food trays
    ctx.fillStyle = '#f77f00';
    ctx.fillRect(38, 9, 6, 3);
    ctx.fillStyle = '#d62828';
    ctx.fillRect(46, 9, 6, 3);
  });

  // 13. Food Court Counter 2: "Fresh Delights" (64x36)
  addTexture('pm_food_counter_2', 64, 36, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(2, 32, 60, 4);

    // White subway tile facade
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(4, 14, 56, 19);
    ctx.fillStyle = '#dee2e6';
    for (let y = 17; y <= 31; y += 4) {
      ctx.fillRect(4, y, 56, 1);
    }
    // Stainless steel counter top
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(2, 12, 60, 3);

    // Overhead green health menu board
    ctx.fillStyle = '#1b4332';
    ctx.fillRect(6, 1, 52, 10);
    ctx.fillStyle = '#74c69d';
    ctx.fillRect(10, 3, 24, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, 6, 30, 1);
    ctx.fillRect(10, 8, 22, 1);

    // Fresh smoothies and bowls
    ctx.fillStyle = '#ff758f';
    ctx.fillRect(38, 9, 4, 3);
    ctx.fillStyle = '#52b788';
    ctx.fillRect(44, 9, 4, 3);
    ctx.fillStyle = '#f4a261';
    ctx.fillRect(50, 9, 4, 3);
  });

  // 14. Food Court Dining Table with Chairs (40x36)
  addTexture('pm_food_table', 40, 36, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(4, 28, 32, 6);

    // Left modern chair
    ctx.fillStyle = '#343a40';
    ctx.fillRect(3, 10, 5, 12);
    ctx.fillStyle = '#495057';
    ctx.fillRect(3, 16, 7, 6);
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(4, 22, 2, 8);
    ctx.fillRect(8, 22, 2, 8);

    // Right modern chair
    ctx.fillStyle = '#343a40';
    ctx.fillRect(32, 10, 5, 12);
    ctx.fillStyle = '#495057';
    ctx.fillRect(30, 16, 7, 6);
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(30, 22, 2, 8);
    ctx.fillRect(34, 22, 2, 8);

    // Central round/square wooden table
    ctx.fillStyle = '#ddb892';
    ctx.fillRect(12, 8, 16, 16);
    ctx.fillStyle = '#b08968';
    ctx.fillRect(13, 9, 14, 14);
    // Table pedestal base
    ctx.fillStyle = '#212529';
    ctx.fillRect(18, 24, 4, 8);
    ctx.fillRect(15, 31, 10, 2);

    // Small centerpiece / table number
    ctx.fillStyle = '#52b788';
    ctx.fillRect(18, 14, 4, 4);
    ctx.fillStyle = '#ffb703';
    ctx.fillRect(19, 13, 2, 2);
  });

  // 15. Food Court Cozy Booth (48x36)
  addTexture('pm_food_booth', 48, 36, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(2, 30, 44, 5);

    // Forest green plush upholstered booth backrest
    ctx.fillStyle = '#2d6a4f';
    ctx.fillRect(4, 4, 40, 14);
    ctx.fillStyle = '#1b4332';
    for (let x = 8; x <= 40; x += 6) {
      ctx.fillRect(x, 6, 1, 10);
    }
    // Booth seat cushion
    ctx.fillStyle = '#40916c';
    ctx.fillRect(4, 18, 40, 8);

    // Wooden table front
    ctx.fillStyle = '#c49a6c';
    ctx.fillRect(10, 18, 28, 12);
    ctx.fillStyle = '#9c6644';
    ctx.fillRect(12, 20, 24, 8);
    // Chrome leg
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(22, 30, 4, 5);
  });

  // 16. Modern Indoor Mall Planter (32x36)
  addTexture('pm_mall_planter', 32, 36, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(2, 30, 28, 5);

    // White architectural planter tub
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(4, 16, 24, 16);
    ctx.fillStyle = '#dee2e6';
    ctx.fillRect(4, 16, 2, 16);
    ctx.fillRect(26, 16, 2, 16);
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(4, 30, 24, 2);

    // Potting soil
    ctx.fillStyle = '#43281c';
    ctx.fillRect(6, 16, 20, 3);

    // Tropical monstera & palm foliage
    ctx.fillStyle = '#1b4332';
    ctx.fillRect(8, 6, 16, 12);
    ctx.fillStyle = '#2d6a4f';
    ctx.fillRect(6, 4, 12, 10);
    ctx.fillRect(14, 3, 12, 11);
    ctx.fillStyle = '#40916c';
    ctx.fillRect(10, 2, 12, 8);
    ctx.fillStyle = '#74c69d';
    ctx.fillRect(12, 4, 4, 3);
    ctx.fillRect(18, 6, 4, 3);
  });

  // 17. Sleek Indoor Mall Bench (48x24)
  addTexture('pm_mall_bench', 48, 24, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(4, 18, 40, 4);

    // Brushed steel legs
    ctx.fillStyle = '#6c757d';
    ctx.fillRect(8, 12, 4, 8);
    ctx.fillRect(36, 12, 4, 8);

    // Polished light oak wooden slats
    ctx.fillStyle = '#ddb892';
    ctx.fillRect(4, 6, 40, 8);
    ctx.fillStyle = '#b08968';
    ctx.fillRect(4, 9, 40, 1);
    ctx.fillRect(4, 12, 40, 1);

    // Aluminum end caps
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(4, 6, 2, 8);
    ctx.fillRect(42, 6, 2, 8);
  });

  // 18. Digital Mall Directory Kiosk (24x36)
  addTexture('pm_directory', 24, 36, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(2, 32, 20, 4);

    // Black totem body
    ctx.fillStyle = '#111215';
    ctx.fillRect(4, 4, 16, 29);
    ctx.fillStyle = '#212529';
    ctx.fillRect(5, 5, 14, 27);

    // Illuminated touchscreen display
    ctx.fillStyle = '#0077b6';
    ctx.fillRect(6, 7, 12, 18);
    // Mall map layout grid
    ctx.fillStyle = '#90e0ef';
    ctx.fillRect(7, 9, 4, 6);
    ctx.fillRect(13, 9, 4, 6);
    ctx.fillRect(7, 17, 10, 6);
    // "You are here" red pulse dot
    ctx.fillStyle = '#ef233c';
    ctx.fillRect(11, 19, 2, 2);

    // Heavy metal base
    ctx.fillStyle = '#495057';
    ctx.fillRect(3, 31, 18, 3);
  });

  // 19. Grand Entrance Glass Sliding Doors (64x40)
  addTexture('pm_entrance_doors', 64, 40, (ctx) => {
    // Aluminum frame
    ctx.fillStyle = '#343a40';
    ctx.fillRect(0, 0, 64, 40);

    // Top illuminated EXIT sign
    ctx.fillStyle = '#10141a';
    ctx.fillRect(20, 2, 24, 6);
    ctx.fillStyle = '#2b9348';
    ctx.fillRect(24, 4, 16, 2); // green exit indicator

    // Glass panels
    ctx.fillStyle = 'rgba(168, 218, 220, 0.45)';
    ctx.fillRect(4, 10, 26, 26);
    ctx.fillRect(34, 10, 26, 26);

    // Frosted safety visual bands
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillRect(4, 22, 26, 2);
    ctx.fillRect(34, 22, 26, 2);

    // Floor rubber welcome runner mat
    ctx.fillStyle = '#212529';
    ctx.fillRect(2, 36, 60, 4);
  });
}



