# DEVELOPMENT LOG: Our Little World

A 2D pixel-art romantic adventure RPG set on the historical **BPUT (Biju Patnaik University of Technology, Rourkela)** campus, built with **React**, **Vite**, and **Phaser 3**.

---

## Milestone 17 — Rocky's Wardrobe & Full Outfit Customization

### 1. Milestone Overview
- Upgraded the wardrobe in **Rocky's personal hostel bedroom in Himalaya Hall of Residence (Boys' Hostel)** into a complete, interactive RPG clothing customization feature (`WardrobeModal.jsx`, `wardrobeModal.css`, `wardrobeData.js`, `rockySpriteGenerator.js`).
- **Physical In-Game Wardrobe Location**:
  - Reused and upgraded the existing wooden almirah object in `HimalayaInteriorMap.js` located at `col 10.5, row 1.9` (interactable at `col 11.1, row 3.6`).
  - Subtle floating interaction indicator: `[E] OPEN WARDROBE`.
  - Upgraded pixel-art almirah texture `int_wardrobe` in `assetGenerator.js` with carved crown molding, double door seam, mirror inset, clothing hanger and folded clothes glimpse, brass ring handles, keyhole, and drawer feet.
  - Kept strictly physical in-world: no wardrobe button on HUD or in Journal.
- **Complete Clothing Catalog (All 100% Free & Unlocked Immediately)**:
  - Zero coins, zero purchases, zero locks, zero quest gates.
  - **Tops (9 items)**: Black T-Shirt, White T-Shirt, Navy Blue T-Shirt, Olive Green T-Shirt (Rocky's default), Oxford Blue Shirt, White Formal Shirt, Black Cozy Hoodie, Grey Heather Hoodie, Maroon Traditional Kurta.
  - **Bottoms (8 items)**: Black Track Pants (Rocky's default), Grey Track Pants, Navy Track Pants, Classic Blue Jeans, Black Denim Jeans, Beige Chinos, Formal Dark Trousers, Traditional White Pajama.
  - **Footwear (4 items)**: White Sneakers, Black Low-Tops, Brown Formal Shoes, Traditional Leather Juttis.
  - **Complete Presets (7 items)**: Everyday Casual (Default), College Casual, Formal (Oxford Blue), White Formal, Cozy Hoodie, Traditional Indian Kurta, Smart Casual.
- **Dynamic Character Sprite Customization (`rockySpriteGenerator.js`)**:
  - Dynamically renders Rocky's 16-frame 32x32 sprite sheet (4 directions: Down, Left, Right, Up x 4 walking/idle frames).
  - Handles distinct clothing silhouettes: short-sleeve tees, full-sleeve button-downs with cuffs and ties/buttons, pullover hoodies with drawstrings and kangaroo pockets, long ethnic kurtas with golden plackets and Nehru collars, track pants with stripes, tailored chinos, denim jeans, and ethnic juttis.
  - Always strictly preserves Rocky's core physical identity: athletic 5'11" build, Indian brown skin tone (`#9b6238`), straight black hair (`#18181b`), and dark glasses frames (`#121215`) with light blue lenses (`#c2eaf7`).
- **Live Interactive Wardrobe UI (`WardrobeModal.jsx`)**:
  - Cozy wooden almirah aesthetic with 4 category tabs (Tops, Bottoms, Footwear, Presets).
  - Large live character preview canvas showing Rocky wearing the currently selected top, bottom, and shoes.
  - 4-direction rotation buttons (`↶ Left`, `▼ Front`, `↷ Right`, `▲ Back`).
  - Clickable item cards with color swatches, category badges, descriptions, and equipped indicators.
  - `[APPLY OUTFIT]` button to instantly save and update Rocky's in-game sprite.
  - Desktop `Esc` key support, touch-responsive mobile layout, and game freeze synchronization.
- **Save Persistence, Migration & Backup Compatibility**:
  - Saved in `StoryManager` under `customOutfit`.
  - Automatically migrates existing legacy saves (`outfit: 'formal'` or `outfit: 'casual'`).
  - Restored cleanly across scene transitions, reloads, and `BackupManager` JSON export/import.
- **Anya Contextual Reactions (`Anya.js`)**:
  - Added new dialogue option `"Ask Anya what she thinks of your outfit"` when talking to Anya.
  - Playful, grounded, context-appropriate responses based on Rocky's equipped top, bottom, and preset.
- **Automated Verification**:
  - Created comprehensive Node.js ESM test suite `tests/wardrobe.test.mjs` (9/9 test suites passed).

### 2. Critical Bug Fix — Wardrobe Apply Outfit Game Freeze
- **Diagnosed Root Cause**:
  1. **WebGL Texture Destruction**: `generateCustomRockySpriteSheet` in `rockySpriteGenerator.js` was calling `scene.textures.remove(textureKey)` which executed `texture.destroy()`. This destroyed all 16 `Frame` objects in the Texture while Rocky's sprite and animations were actively using them.
  2. **Stale Animation Lock (`ignoreIfPlaying = true`)**: `Player.js` called `this.play('rocky-idle-' + dir, true)`. Because `ignoreIfPlaying` was `true`, Phaser detected `this.currentAnim.key === key` and skipped restarting the animation. The sprite continued pointing to the destroyed Animation instance whose frames had `frame.source === null`, causing an uncaught `TypeError` in WebGL batch rendering / animation update loop on the very next RAF tick, immediately killing Phaser's game loop and permanently freezing the game.
  3. **Duplicate/Zombie Player Event Handlers**: On scene transitions, previous `Player` instances were not destroyed or unsubscribed, causing zombie Player instances from inactive scenes to process outfit changes and corrupt textures.
  4. **Canvas Focus Lost**: Clicking `[APPLY OUTFIT]` left HTML focus on a button being unmounted from the DOM, causing keyboard inputs to drop.
- **Implemented Fixes**:
  - `src/game/assets/rockySpriteGenerator.js`: If `textureKey` already exists, dynamically update the 2D canvas context in-place via `ctx.clearRect` and `ctx.drawImage` and invoke `source.update()` (`renderer.updateCanvasTexture`). Preserves all 16 `Frame` objects and WebGL textures with zero destroyed frames or null reference errors.
  - `src/game/entities/Player.js`: Bound `shutdown` event to `this.destroy()` to prevent zombie event listeners across scenes. In `applyCustomOutfit()`, safely stopped running animations, regenerated texture in-place, re-initialized animations, and restarted the idle animation with `ignoreIfPlaying = false`.
  - `src/components/WardrobeModal.jsx`: In `handleApply()`, calls `storyManager.setWardrobeOpen(false)` first, persists outfit, and invokes `refocusGameCanvas()` to return keyboard/gamepad focus to `#game-container canvas`. Added unmount cleanup effect.
  - `public/sw.js`: Bumped cache version to `v28`.
  - `tests/e2e/game.spec.js`: Updated Test 8 with full real interaction test: opening wardrobe, selecting preset, applying outfit, verifying modal closes and game is unfrozen, moving player south with WASD, reopening wardrobe, testing Escape key, applying second outfit, verifying immediate movement, checking save persistence in StoryManager and localStorage, and testing Journal modal pause/resume.
- **Automated Verification**:
  - `tests/wardrobe.test.mjs`: 9/9 unit tests passed.
  - `tests/firefly.test.mjs`: 12/12 unit tests passed.
  - `tests/e2e/game.spec.js`: Test 8 (Wardrobe Lifecycle & In-Game Outfit Change Verification) passed on both Desktop Chrome and Mobile Landscape.

---

## Milestone 15 — Plutone Mall Date: Moana 2 & Food Court

### 1. Milestone Overview
- Added an explorable pixel-art destination: **Plutone Mall** (`PlutoneMallScene.js`, `PlutoneMallMap.js`), a cozy shopping mall containing:
  - Grand entrance with glowing signage reading "PLUTONE MALL" and automatic sliding glass doors.
  - Movie theatre (Plutone Cinemas) featuring marquee lighting, ticket box office, concessions counter, original non-copyrighted ocean-adventure movie poster inspired by *Moana 2*, general adventure movie poster, and Auditorium 3 double doors.
  - Bustling food court featuring food counters ("Tasty Bites" and "Fresh Delights"), multiple dining tables, cozy upholstered booths, and tray counters.
  - Central atrium with indoor tropical planters, digital touch directory kiosk, modern benches, and glass balustrades.
- Implemented **Chapter 5 — Plutone Mall Date: Moana 2 & Food Court** (`src/data/storyChapter5.js`):
  - Grounded authentic real date memory: Rocky and Anya went on a date to Plutone Mall, watched *Moana 2* together at the cinema, and enjoyed something tasty at the food court.
  - Date strictly marked as **unspecified** (`isDated: false`, `dateLabel: 'Date not specified'`). No invented calendar dates, romantic melodrama, or fabricated food items.
  - Added Quest `q_ch5_plutone_mall` with 3 sequential objectives (travel together, watch Moana 2 at box office, enjoy food court meal) and Memory 7 (`mem_7_plutone_mall`).
  - Added side-effect-free read-only memory replay in `src/data/memoryReplay.js` and timeline entry `tl_plutone_mall`.
  - Added `slot_plutone_mall` (`Plutone Mall — Cinema & Food Court`) to `ScrapbookStorage.js`.
  - Added travel options to Plutone Mall from BPUT Main Gate (`bputCampusData.js`) and from Anya's campus dialogue choices (`Anya.js`) when Chapter 4 is completed.

### 2. Exact Files Modified & Created
1. `src/data/storyChapter5.js` *(Created)*:
   - Exported `CHAPTER_5_META`, `CHAPTER_5_MEMORIES` (Memory 7), `CHAPTER_5_QUESTS` (`q_ch5_plutone_mall`), `ensureChapter5Unlocked`, `buildPlutoneMallCinemaDialogue`, `buildPlutoneMallFoodCourtDialogue`, and `buildPlutoneMallReflectionDialogue`.
2. `src/data/storyChapter4.js` *(Modified)*:
   - Updated Memory 6 unlock handler to seamlessly call `ensureChapter5Unlocked(storyManager)`.
3. `src/data/memoryReplay.js` *(Modified)*:
   - Appended Memory 7 (`mem_7_plutone_mall`) to `ALL_STORY_MEMORIES` (total 7 memories).
   - Appended `tl_plutone_mall` (undated) to `RELATIONSHIP_TIMELINE_ENTRIES`.
   - Wired Memory 7 read-only replay pages via `buildPlutoneMallReflectionDialogue`.
4. `src/game/systems/ScrapbookStorage.js` *(Modified)*:
   - Registered `slot_plutone_mall` in `SCRAPBOOK_PHOTO_SLOTS`.
5. `src/components/JournalModal.jsx` *(Modified)*:
   - Added `CHAPTER_5_MEMORY_ITEMS`.
   - Synced unlocks with `ensureChapter5Unlocked(storyManager)`.
   - Added `CHAPTER 5 — PLUTONE MALL` memory card section.
   - Updated empty quests text to reflect Chapters 1–5 completion.
6. `src/game/assets/assetGenerator.js` *(Modified)*:
   - Added `generatePlutoneMallAssets(scene)` with 19 original procedural pixel-art mall textures: `pm_floor_tile`, `pm_floor_pattern`, `pm_wall_mall`, `pm_glass_railing`, `pm_mall_sign`, `pm_cinema_marquee`, `pm_poster_ocean`, `pm_poster_adventure`, `pm_cinema_doors`, `pm_box_office`, `pm_concession_stand`, `pm_food_counter_1`, `pm_food_counter_2`, `pm_food_table`, `pm_food_booth`, `pm_mall_planter`, `pm_mall_bench`, `pm_directory`, `pm_entrance_doors`.
7. `src/game/assets/preloadManifest.js` *(Modified)*:
   - Added `plutone_mall` procedural generation task to `PRELOAD_TASKS`.
8. `src/game/world/PlutoneMallMap.js` *(Created)*:
   - Designed 32x24 map (1024x768 px) layout, obstacles, layers, interactables (`pm_exit_doors`, `pm_cinema_box_office`, `pm_cinema_doors`, `pm_poster_ocean`, `pm_poster_adventure`, `pm_concessions`, `pm_food_counter_1`, `pm_food_counter_2`, `pm_dining_table_main`, `pm_directory`), `getLocationLabel`, and `getNearbyInteractable`.
9. `src/game/scenes/PlutoneMallScene.js` *(Created)*:
   - Created full Phaser scene with Player, Anya NPC + `FollowPathAI`, `InteractionSystem`, `HUDSystem`, `AtmosphereSystem` (`mode: 'indoor'`), `CameraZoomSystem`, and entry/exit transitions.
10. `src/game/entities/Anya.js` *(Modified)*:
    - Added `sceneContext === 'plutone_mall'` dialogue and post-Chapter 4 campus dialogue choice to travel to Plutone Mall.
11. `src/game/world/bputCampusData.js` *(Modified)*:
    - Added travel choice to Plutone Mall from BPUT Main Gate dialogue.
12. `src/game/config/gameConfig.js` & `src/App.jsx` *(Modified)*:
    - Registered `PlutoneMallScene` in game configuration and `scenesToStop`.
13. `public/sw.js` *(Modified)*:
    - Bumped `CACHE_VERSION` to `v19`.
14. `tests/e2e/game.spec.js` *(Modified)*:
    - Updated Tests 3, 4, 5 for 7 memories compatibility and added **Test 6: Milestone 15 — Plutone Mall exploration, Moana 2 cinema, food court & Memory 7 date unlock**.

### 3. Verification & Test Results
- **Production Build (`npm run build`)**: **Passed (Exit code 0)** — 75 modules transformed, built in 9.16s.
- **Automated Playwright Suite (`npx playwright test`)**: **Passed (12/12 passed in 1.4m)**:
  - 1. PWA resources, manifest, icons, service worker & zero console errors (Desktop + Mobile)
  - 2. Initial loading, Main Menu -> New Journey, Rocky movement, CUPGS transition & Journal (Desktop + Mobile)
  - 3. All 7 Memories Replay, Scrapbook Timeline & Backup Export/Import (Desktop + Mobile)
  - 4. Narrow Portrait Mobile (390x844) Journal 2x2 Tabs & Phone Modal Layout (Desktop + Mobile)
  - 5. Phone chat zoom lifecycle & background camera state preservation (Desktop + Mobile)
  - 6. Milestone 15 — Plutone Mall exploration, Moana 2 cinema, food court & Memory 7 date unlock (Desktop + Mobile)

---

## Critical Bug Fix: Chat Pinch/Zoom Background Scaling Isolation & Camera State Persistence

### 1. Root Cause Identified
1. **CSS `touch-action: pan-y pinch-zoom` Triggered Native Browser Page Zoom**:
   - Inside `src/styles/index.css`, `.phone-messages` had `touch-action: pan-y pinch-zoom;`.
   - The `pinch-zoom` value explicitly instructed modern mobile and desktop browsers to perform **native page/visual-viewport zoom** on multi-finger pinch gestures.
   - When the user pinched to read Anya's messages, the browser zoomed the entire webpage (including the Phaser canvas behind the modal).
   - Closing the phone modal does not (and cannot) reset browser-level visual viewport scaling, leaving the entire game world stuck zoomed in.
2. **Missing `e.preventDefault()` on Trackpad / Wheel Events**:
   - On trackpads and mouse wheels with Ctrl held, browsers dispatch native `wheel` events with `e.ctrlKey === true` as a pinch-to-zoom action.
   - The modal's previous wheel listener called `e.stopPropagation()`, but NEVER called `e.preventDefault()`, allowing Chrome/Brave/Edge to trigger browser page zoom.
3. **Passive React Synthetic Touch Listeners**:
   - In React 18, React attaches touch listeners to `#root` as passive handlers by default. Calling `e.preventDefault()` inside a React synthetic `onTouchMove` was ignored by the browser with a console violation, failing to block the browser's native zoom.
4. **Phaser Window Touch Capturing**:
   - Phaser's `TouchManager` registers `window.top.addEventListener('touchstart')` by default. Multi-finger touches on the modal registered active pointers inside Phaser's input system.
   - When the phone modal closed with `pointer-events: none` on `.phone-backdrop.is-closing`, remaining touches on the screen bled into the canvas and triggered `CameraZoomSystem.handlePointerMove`, forcing the Phaser camera zoom to `MAX_CAMERA_ZOOM = 1.80x` right after the saved camera state had been restored.
5. **Chat Bubble Text Had Hardcoded `font-size`**:
   - `.phone-bubble-text` and `.phone-reflection-text` had hardcoded `font-size: 11.8px;` in CSS, completely ignoring parent `fontScale` styles. Users attempting to pinch-to-zoom could not enlarge the text locally, leading them to pinch harder and triggering browser-level zoom.

### 2. Exact Files and Functions Modified
1. `src/styles/index.css`:
   - Removed `pinch-zoom` from `.phone-messages`: set to `touch-action: pan-y;` to allow clean vertical message scrolling without browser page zoom.
   - Added `touch-action: none;` on `.phone-backdrop` and `.phone-device`.
   - Introduced CSS custom property `--phone-chat-scale` with dynamic variables `--chat-font-size`, `--chat-meta-size`, and `--chat-title-size`.
   - Updated `.phone-bubble-text`, `.phone-bubble-meta`, `.phone-reflection-title`, and `.phone-reflection-text` to consume `var(--chat-font-size)` and related variables.
   - Added `.game-viewport.has-active-modal .game-canvas-container { pointer-events: none !important; }` to physically block all canvas interaction while any modal is open.
   - Removed `pointer-events: none` from `.phone-backdrop.is-closing` so closing fade-outs never leak touches to the underlying canvas.
2. `src/components/PhoneMessengerModal.jsx`:
   - Converted zoom handling to native DOM listeners registered on `backdropRef` with `{ passive: false }`:
     - `wheel`: Prevents browser zoom on `e.ctrlKey` with `e.preventDefault()` while smoothly adjusting `fontScale` (+/-0.05). Non-Ctrl wheel allows natural message scrolling.
     - `touchstart` & `touchmove`: Checks `e.touches.length === 2`, calls `e.preventDefault()` and `e.stopPropagation()`, and calculates pinch ratio to scale `fontScale` strictly between `1.0x` and `1.5x`.
     - `gesturestart`, `gesturechange`, `gestureend`: Blocks Safari/WebKit proprietary gestures with `e.preventDefault()`.
   - Wired `fontScale` into `.phone-messages` via `style={{ '--phone-chat-scale': fontScale }}`.
   - Guaranteed full reset of `fontScale = 1.0` and gesture state on session open, reflection completion, close, and unmount.
3. `src/App.jsx`:
   - Added `isModalOpen` subscription to `storyManager` to toggle `.has-active-modal` on the root viewport container.
4. `src/game/systems/CameraZoomSystem.js`:
   - Enhanced modal open/close lifecycle: disabled `this.scene.input.enabled = false` while modal is active.
   - On modal close, restored `this.scene.input.enabled = true`, reset any stuck pointers in Phaser's input manager, and applied a 350ms grace period (`modalCloseGracePeriodUntil`) with `this.activeTouches.clear()`.
   - Restored camera zoom and target zoom strictly to `savedCameraState`.
5. `public/sw.js`:
   - Bumped `CACHE_VERSION` from `v17` to `v18` to purge stale service worker caches on Vercel immediately.
6. `tests/e2e/game.spec.js`:
   - Fixed `getCameraState()` accessor to correctly read live Phaser camera zoom from the active scene.
   - Updated automated regression test **Test 5** to simulate real multi-touch 2-finger pinch gestures and trackpad `WheelEvent` with `ctrlKey: true` on the phone modal, verifying background camera invariance, chat text scaling, modal close camera restoration, and gameplay camera zoom resumption.

### 3. Tests Performed and Actual Results
- **Production Build (`npm run build`)**:
  - Result: **Passed (Exit code 0)** — 72 modules transformed, built in 7.62s.
- **Automated Regression Suite (`npx playwright test -g "5. Phone chat zoom lifecycle"`)**:
  - Result: **Passed (2/2 passed in 22.5s)** across `desktop-chrome` and `mobile-landscape`.
- **Full Playwright Test Suite (`npx playwright test`)**:
  - Result: **Passed (10/10 passed in 1.0m)** — All 10 tests across desktop and mobile suites passed with zero errors.

### 4. Remaining Limitations
- None. Chat zooming is strictly isolated to CSS custom property text scaling on `.phone-messages`. The Phaser game canvas, camera zoom, player coordinates, and browser page zoom remain completely invariant during and after phone interactions.

### 5. Exact Commands Used
- `npm run build`
- `npx playwright test -g "5. Phone chat zoom lifecycle"`
- `npx playwright test`
- `git add -A && git commit -m "..." && git push origin main`

---

## Critical Bug Fix: Phone Chat Zoom Lifecycle & Background Camera State Preservation

### 1. Root Cause Identified
1. **Coupling of Modal Zoom and Game Camera State**:
   - Previously, opening the phone chat was triggering hardcoded resets (`resetZoom()`) in `CameraZoomSystem`, which overwrote the player's existing camera zoom and position.
   - When the user read messages inside the phone modal, scroll wheel events leaked through React synthetic handlers to the underlying canvas, causing Phaser's `CameraZoomSystem` to register zoom-in commands.
   - The phone UI itself lacked an independent entrance/exit animation; developers had previously attempted to compensate by altering viewport meta tags and global touch actions, which caused browser-level magnification glitches and viewport lockups on trackpad/touch devices.
2. **Missing State Preservation & Hardcoded Resets**:
   - When exiting the phone chat (via close button, completion button, or Escape key), `CameraZoomSystem` had no concept of the user's prior camera state before opening the phone, leading to distorted views where the world remained stuck at incorrect zoom levels.
3. **Double Wheel Propagation**:
   - Synthetic React event handlers (`onWheel`) did not stop native DOM wheel capture from propagating down to Phaser's canvas input listener during phone messaging.

### 2. Exact Files and Functions Modified
1. `src/components/PhoneMessengerModal.jsx`:
   - Added `isClosing` state and timer refs (`closeTimerRef`) to manage the smooth zoom-out exit animation.
   - Added native capture-phase wheel isolation (`blockWheel`) on `backdropRef` to stop any wheel propagation from reaching the Phaser canvas or window.
   - Updated `handleClose` and `handleCompleteReflection` to play the smooth zoom-out animation (200ms `phoneZoomOut`) before unmounting via `storyManager.closePhoneSession()`.
   - Removed destructive meta-viewport manipulation hacks.
2. `src/styles/index.css`:
   - Added `@keyframes phoneZoomIn` (scale 0.85 -> 1.0, opacity 0 -> 1 over 0.24s with cubic-bezier ease-out).
   - Added `@keyframes phoneZoomOut` (scale 1.0 -> 0.85, opacity 1 -> 0 over 0.2s with cubic-bezier ease-in).
   - Added `.phone-backdrop.is-closing` and `.phone-device.is-closing` classes.
   - Cleaned up global `touch-action: none` from `html, body, #root`.
3. `src/game/systems/CameraZoomSystem.js`:
   - Implemented `savedCameraState`: records `{ currentZoom, targetZoom }` when a modal (phone/journal) opens.
   - When modal closes, restores the exact prior camera state (`targetZoom`, `currentZoom`, `applyZoom`), guaranteeing the background game world returns to its exact previous visual state.
   - Fully blocked all camera zoom mutations (`handleWheel`, `handleWindowKeyDown`, `handlePointerDown`, `handlePointerMove`, `zoomIn`, `zoomOut`, `resetZoom`, `setZoom`, and `update`) while `storyManager.isModalOpen()` is active.
   - Cleaned up `savedCameraState` in `destroy()`.
4. `src/components/GameCanvas.jsx`:
   - Exposed `window.__PHASER_GAME__` with safe cleanup for direct end-to-end testing and QA inspection.
5. `src/App.jsx` & `index.html`:
   - Removed aggressive global `touchmove` / `gesturestart` preventDefault listeners that interfered with browser layout.
6. `public/sw.js`:
   - Bumped `CACHE_VERSION` to `'v17'` to ensure users on Vercel immediately receive the clean bundle.
7. `tests/e2e/game.spec.js`:
   - Added automated regression test **Test 5: "Phone chat zoom lifecycle & background camera state preservation"** covering phone opening, message advancement, background camera invariance, close button zoom-out, Esc key closing, and repeated interaction cycles.

### 3. Tests Performed and Actual Results
- **Production Build (`npx vite build`)**:
  - Result: **Passed (Exit code 0)** — 72 modules transformed, built in 7.81s, zero warnings or errors.
- **Automated Regression Suite (`npx playwright test -g "Phone chat zoom lifecycle"`)**:
  - Project `desktop-chrome`: **PASSED (6.5s)**
  - Project `mobile-landscape`: **PASSED (6.4s)**
- **Full Playwright Test Suite (`npx playwright test`)**:
  - 10 tests across desktop & mobile projects: **10 passed (59.4s)**. Zero failures. Zero regressions.

### 4. Remaining Limitations
- None. Phone zoom-in/zoom-out is strictly confined to the CSS transform layer of `.phone-device`, leaving Phaser's 2D game camera, player coordinates, and background scenes 100% invariant throughout the entire lifecycle.

### 5. Exact Commands Used
- `npx vite build`
- `npx playwright test -g "Phone chat zoom lifecycle"`
- `npx playwright test`
- `git add -A && git commit -m "..." && git push origin main`

---

## Post-Release Polish: Camera Zoom System, HUD Positioning & Service Worker Cache Invalidation

### Summary & Root Cause Analysis
- **Issue Reported**: After zooming, the screen was stuck and zoomed out/distorted (`localhost:3000`), with the quest tracker and minimap cut off, and the location badge pushed completely off-screen. Zooming out did not restore normal screen fit.
- **Root Cause Identified**:
  1. **Nested Phaser Containers without `scrollFactor(0)`**: Inside `HUDSystem.js`, child containers (`badgeContainer`, `questContainer`, `hintContainer`, `zoomWidgetContainer`, `minimapContainer`) did not inherit `scrollFactor(0)` from the parent `hudContainer`. When `alignSingleUI` modified `hudContainer` position and scale, Phaser's camera matrix offset child containers by `camera.scrollX/scrollY`, pushing the top badge off-screen and cutting off the quest tracker as Rocky moved towards CUPGS.
  2. **Service Worker Cache Staleness**: In `public/sw.js`, `CACHE_VERSION` was still `'v12'`. Browsers visiting `localhost:3000` with an active service worker served the old cached JS bundle from Milestone 12 where `minZoom` was `0.65`, preventing the updated bundle from executing.
  3. **Stale Stored Zoom**: The browser retained `localStorage['our_little_world_zoom_v1'] = '0.65'`, which was lower than the intended normal fit (`1.00x`).
- **Complete Resolution**:
  1. **Enforce `setScrollFactor(0)` on all HUD Child Containers**: Explicitly set `.setScrollFactor(0)` on `badgeContainer`, `questContainer`, `hintContainer`, `zoomWidgetContainer`, and `minimapContainer` so they remain strictly fixed to viewport screen coordinates regardless of camera scroll.
  2. **Synchronous Immediate Reset in `<head>` (`index.html`)**: Added an inline script in `<head>` executing before any scripts: wipes any stored zoom `< 1.00` or invalid, and on `localhost`/`127.0.0.1` unregisters stale service workers and purges old CacheStorage caches.
  3. **Strict Clamping & Lock to (0, 0)**: In `CameraZoomSystem.js`, `applyZoom` guarantees `safeZoom = Math.max(1.00, zoom)`. When `zoom <= 1.00`, `alignSingleUI` unconditionally locks `el.setScale(1.0)` and `el.setPosition(0, 0)`.
  4. **Enforced Zoom-Out Reset**: `zoomOut()` checks `if (this.targetZoom <= this.minZoom + 0.01)` and immediately calls `this.resetZoom()`, instantly snapping camera and UI back to standard 1.00x normal fit.
  5. **Bypass Service Worker on Localhost**: In `src/game/systems/pwaManager.js`, service worker registration is bypassed on `localhost` and `127.0.0.1` to prevent development/preview builds from caching stale bundles.
  6. **Service Worker Cache Version Bumped to `v15`**: In `public/sw.js`, bumped cache version to `v15`, added `self.skipWaiting()` on install, and automatic cache eviction + `clients.claim()` on activate.
  7. **Phone Chat Zoom Isolation & Guaranteed Close Reset**:
     - Auto-reset camera zoom to standard `1.00x` when phone chat or journal opens **AND** when it finishes / closes.
     - Added a 600ms grace period after modal close to block accidental zoom triggers from touch release or trackpad scroll momentum.
     - Bound intuitive pinch-to-zoom directly inside the phone device for font scaling (`1.0x` to `1.4x`) with `touch-action: pan-y;` on message feeds and `touch-action: none;` on backdrops, preventing browser page magnification.
     - Enlarged touch hit areas on HUD zoom buttons (`[-]`, `[1.0x]`, `[+]`) to finger-friendly 26x22px and 32x22px rectangles for seamless mobile and trackpad clicking.

---

## Milestone 14: Live Deployment, Real-Device QA & Release (Current)

### Deployment Status
- **Current Status**: **LIVE on Vercel** and **Pushed to GitHub**: [https://github.com/turanya/our-little-world](https://github.com/turanya/our-little-world).
- **Hosting Platform**: Vercel (`vercel.json` configured with Vite preset, immutable asset caching, PWA cache-busting headers, and SPA rewrites).
- **PWA Service Worker**: `v15` active with immediate client claim and automatic cache eviction.
- **Verification**: Production build verified (`dist/`), Playwright E2E passed, responsive across desktop and mobile devices.

---

## Milestone 12: Deployment, PWA & Release-Ready Packaging

### Implemented Features

#### 1. Deployment Readiness & Base-Path Handling (`vite.config.js`, `index.html`, Hosting Configs)
- Updated `vite.config.js` to set `base: resolveDeployBasePath(process.env.VITE_BASE_PATH)` defaulting to relative **`'./'`**, which works reliably across both root-domain hosting (Netlify, Vercel) and subpath hosting (GitHub Pages `/<repo>/`), while still supporting explicit `VITE_BASE_PATH` overrides.
- Converted all static head links in `index.html` (`./manifest.webmanifest`, `./favicon.ico`, `./icons/icon-192.png`, `./icons/apple-touch-icon.png`) to relative paths so zero assets break on subpath hosting.
- Added ready-to-use hosting configurations (zero secrets/tokens):
  - **`netlify.toml`**: `npm run build` -> `dist`, `no-cache` headers on `/sw.js` & `/manifest.webmanifest`, `immutable` caching on `/assets/*`, security headers, and SPA redirect.
  - **`vercel.json`**: Vite preset (`npm run build` -> `dist`), `no-cache` headers on `/sw.js` & `/manifest.webmanifest`, `immutable` asset caching, and SPA rewrites.
  - **`.github/workflows/deploy-pages.yml`**: Official GitHub Actions Pages workflow (`actions/configure-pages@v5`, `upload-pages-artifact@v3`, `deploy-pages@v4`) building with `VITE_BASE_PATH="./"`.

#### 2. Progressive Web App — Original Pixel-Art Icons, Manifest & Safe Service Worker
- **Original Pixel-Art App Icons (`public/icons/`)**:
  - `icon-192.png` (`192x192`, `any`)
  - `icon-512.png` (`512x512`, `any`)
  - `icon-maskable-512.png` (`512x512`, `maskable` with adaptive icon safe-zone design)
  - `apple-touch-icon.png` (`180x180` for iOS Add to Home Screen)
  - Crafted in Our Little World's twilight-indigo (`#14121e`), warm amber (`#e59866`), golden (`#fce068`), and rose-heart palette.
- **Web App Manifest (`public/manifest.webmanifest`)**:
  - Relative `id`, `start_url`, `scope` (`"./"`), `display: "standalone"`, `orientation: "landscape"`, matching `background_color` & `theme_color` (`"#14121e"`), and all 3 required icon purposes (`192x192 any`, `512x512 any`, `512x512 maskable`).
- **Installability & Mobile Viewport Polish (`index.html`, `src/styles/index.css`)**:
  - Added `viewport-fit=cover`, `theme-color`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `100dvh` viewport sizing, and `env(safe-area-inset-*)` padding for notched phones.
- **Update-Safe, Privacy-Respecting Service Worker (`public/sw.js` & `src/game/systems/pwaManager.js`)**:
  - Registers only in production builds (`import.meta.env.PROD`) so Vite dev HMR is untouched.
  - **Network-First** for HTML navigation (`./` & `./index.html`) with offline cache fallback — prevents stale deployments while allowing full offline reloads after first visit.
  - **Cache-First** for immutable hashed `/assets/*` JS/CSS chunks; **Stale-While-Revalidate** for manifest & icons.
  - **Strict Privacy Guard**: Explicitly bypasses non-`GET` requests, cross-origin URLs, `data:` URLs (personal scrapbook photos), `blob:` URLs (backup downloads), and `.json` backup files.
  - **Clean Updates**: Evicts outdated `our-little-world-cache-*` caches on `activate` and surfaces a subtle non-intrusive pixel-art banner (`"A newer version of Our Little World is ready — REFRESH"`) in `src/App.jsx` so players update safely without losing mid-session state.

---

### Modified & Created Files (Milestone 12)

| File | Status | Description |
| :--- | :--- | :--- |
| `public/manifest.webmanifest` | **Created** | Valid PWA web app manifest (`standalone`, `landscape`, `#14121e` theme, relative paths). |
| `public/sw.js` | **Created** | Versioned Service Worker (`our-little-world-cache-v12`) with network-first navigation, offline reload fallback, old-cache eviction, and privacy bypass rules. |
| `public/icons/icon-192.png` | **Created** | Original `192x192` pixel-art PWA icon. |
| `public/icons/icon-512.png` | **Created** | Original `512x512` pixel-art PWA icon. |
| `public/icons/icon-maskable-512.png` | **Created** | Original `512x512` maskable pixel-art Android adaptive icon. |
| `public/icons/apple-touch-icon.png` | **Created** | Original `180x180` pixel-art iOS Home Screen icon. |
| `src/game/systems/pwaManager.js` | **Created** | Production-only SW registration, update notification hook, and pure testable cache-policy & base-path helpers. |
| `netlify.toml` | **Created** | Netlify build, cache-control headers, security headers, and SPA redirect config. |
| `vercel.json` | **Created** | Vercel Vite build, cache-control headers, and SPA rewrite config. |
| `.github/workflows/deploy-pages.yml` | **Created** | GitHub Actions workflow to build & deploy `dist/` to GitHub Pages. |
| `vite.config.js` | **Modified** | Configured relative default base (`'./'`) with `VITE_BASE_PATH` override support alongside vendor chunk splitting. |
| `index.html` | **Modified** | Added relative manifest/icon/apple-touch-icon links, theme-color, PWA meta tags, and `viewport-fit=cover`. |
| `src/App.jsx` | **Modified** | Wired `registerServiceWorker()` and subtle pixel-art `"REFRESH"` update banner. |
| `src/styles/index.css` | **Modified** | Added `100dvh`, `env(safe-area-inset-*)` safe-area spacing, and `.pwa-update-banner` styling. |
| `README.md` & `DEVELOPMENT_LOG.md` | **Updated** | Added deployment guides (Netlify/Vercel/GitHub Pages), PWA install steps, safe sharing guide, troubleshooting, and Milestone 12 logs. |

---

### Dependencies

- **Production**: `phaser@^3.90.0`, `react@^18.3.1`, `react-dom@^18.3.1`
- **Development**: `@vitejs/plugin-react@^4.3.4`, `vite@^6.0.1`

*(Zero new external dependencies added.)*

---

### Test Results & Verification (Milestone 12)

1. **Production Build (`npm run build` — default `./` base)**:
   - **Result**: Passed with **Exit code 0** (`71 modules transformed`, built in `9.40s`, zero warnings).
   - **Emitted Production Output (`dist/`)**:
     - `dist/index.html` (`1.53 kB` / `0.64 kB` gzip) — uses relative `./assets/...`, `./manifest.webmanifest`, `./icons/...`, `./favicon.ico`.
     - `dist/assets/vendor-phaser-*.js` (`1,481.73 kB` / `339.85 kB` gzip)
     - `dist/assets/vendor-react-dom-*.js` (`130.43 kB` / `41.79 kB` gzip)
     - `dist/assets/vendor-react-*.js` (`12.09 kB` / `4.53 kB` gzip)
     - `dist/assets/index-*.js` (`246.96 kB` / `62.55 kB` gzip)
     - `dist/assets/index-*.css` (`16.89 kB` / `3.88 kB` gzip)
     - `dist/manifest.webmanifest`, `dist/sw.js`, `dist/favicon.ico`, and all 4 PNG icons in `dist/icons/`.
2. **Subpath Base-Path Build (`VITE_BASE_PATH="/our-little-world/" npm run build`)**:
   - **Result**: Verified `dist/index.html` emits `/our-little-world/assets/index-*.js`, then cleanly rebuilt default relative `./` `dist/`.
3. **Automated Milestone 12 Verification Suite (Node.js ESM — all 5 suites passed)**:
   - **Test 1 (Build Output, Asset Paths & PNG Integrity)**: Verified relative asset paths, separated vendor chunks, `sw.js`, and valid PNG magic headers + exact pixel dimensions (`192x192`, `512x512`, `512x512`, `180x180`) on all 4 icons.
   - **Test 2 (Manifest Validity)**: Verified `dist/manifest.webmanifest` JSON schema, `standalone`, `landscape`, `#14121e` theme/background, and verified every icon `src` resolves to an existing file in `dist/`.
   - **Test 3 (Service Worker Policy, Cache Eviction & Simulated Offline Reload)**: Executed `dist/sw.js` in a sandboxed VM with mock `caches`/`fetch`/`clients` — verified app-shell precaching on `install`, old `v11` cache eviction on `activate` (preserving unrelated caches), `clients.claim()`, online network-first HTML fetch, **offline reload fallback to cached `./index.html`**, `SKIP_WAITING` update handling, and strict bypass of `.json` backups, `data:` photo URLs, `blob:` URLs, `POST`, and cross-origin requests.
   - **Test 4 (Base-Path & Hosting Configs)**: Verified `resolveDeployBasePath()` across 5 edge cases and validated `netlify.toml`, `vercel.json`, and `.github/workflows/deploy-pages.yml`.
   - **Test 5 (Core Gameplay Regression)**: Verified Chapter 1 -> 2 -> 3 -> 4 progression (6/6 memories, 6/6 quests), Walk-Together restricted hostel boundary stop, Backup export/import + scrapbook photo restore, and pure side-effect-free 6-memory replay.
4. **Automated Browser / Real-Device QA Status**:
   - Automated Chrome DevTools inspection remains unavailable on this machine (`DevToolsActivePort` not enabled). Visual rendering of the production preview, live PWA installation prompts, iOS/Android orientation lock, touch D-pad feel, and live audio playback have **not** been tested by an automated browser or physical phone agent.

---

### Manual Production & Mobile QA Checklist

Run `npm run build && npm run preview` and open `http://localhost:4173` (or test on your deployed HTTPS URL on both laptop and phone):

- [ ] **Production Loading & Main Menu**: Verify `PreloadScene` pixel-art progress bar reaches `100%` into `MainMenuScene`. Confirm `NEW JOURNEY` vs `CONTINUE` + overwrite confirmation modal works cleanly.
- [ ] **All 5 Locations & Transitions**: Walk and transition smoothly through **BPUT Campus**, **CUPGS** (check Classroom A bench seating), **BPUT Canteen** (check subtle chatter bubbles), **Himalaya Hall** (wardrobe outfit switch, rest-at-bed time cycle, sealed Ganga Hall door), and **Hanuman Vatika** (peaceful garden spots + Memory 6).
- [ ] **Rocky, Anya & Walk-Together Mode**: Confirm Rocky is sole player character; verify Anya's schedule before/after Chapter 3; toggle Walk-Together Mode (`[F]` or via Anya/Journal) after June 5, 2023 and confirm Anya stops respectfully outside the Ganga/Himalaya hostel boundary.
- [ ] **All 4 Chapters & 6 Memories**: Confirm Memories 1–6 unlock, appear in Journal (`MEMORIES` + `SCRAPBOOK` Timeline with Confirmed Date vs Undated Memory badges), and replay cleanly with `REPLAY MODE — Progress Unchanged`.
- [ ] **Scrapbook Photo Upload, Backup & Reset**: Attach a real photo + caption, click `EXPORT BACKUP`, test `IMPORT BACKUP` (verify preview, Cancel, and invalid file rejection), and verify `RESET PROGRESS` confirmation.
- [ ] **Mobile Touch, Narrow Screens, Orientation & Audio**: Test D-pad + `[E]` button, landscape rotation on phone, Journal 2×2 mobile tabs, `NightLine` phone modal sizing, and `[N]` mute toggle.
- [ ] **PWA Install & Offline Reload (HTTPS Deploy)**: Add to Home Screen on Android Chrome / iOS Safari, open once online, turn on Airplane Mode, reload, and verify the game launches offline with saves intact.

---

### Unresolved Issues / Limitations
- **Not Yet Hosted Live**: Requires user authorization/action to drag-and-drop `dist/` to Netlify Drop or push to a GitHub/Vercel/Netlify account.
- **No Automated Browser/Device Visual Testing**: Live visual, touch, audio, and PWA install checks must be performed manually using the checklist above.

---

### Exact Run Commands

```powershell
# Navigate to project root
cd C:\Users\spyan\.gemini\antigravity\scratch\our-little-world

# Install dependencies
npm install

# Local development server (http://localhost:3000)
npm run dev

# Build deployment-ready production bundle (dist/)
npm run build

# Preview production build locally (http://localhost:4173)
npm run preview
```

---

### Next Recommended Milestone: Milestone 13 — Live Publishing & Future Memory Chapters
1. **Publish Live Shareable Link**: Deploy `dist/` via Netlify Drop (or push to a private GitHub repo connected to Netlify/Vercel) and complete the Manual Production & Mobile QA Checklist on a real phone and laptop.
2. **Future Story Chapters (Chapter 5+)**: Add subsequent real memories cleanly whenever desired using the established modular `src/data/storyChapter*.js`, `PhoneMessengerModal`, `memoryReplay.js`, and `RELATIONSHIP_TIMELINE_ENTRIES` architecture.

---

## Milestone 11: Release Polish, Performance & Backup System (Completed)

### Character Roles, Story & World Integrity (Preserved)
- All story facts across Chapters 1–4 (6 memories), Rocky's sole playable role, Anya's NPC role & Walk-Together Mode, historical BPUT campus geography, Ganga/Himalaya hostel restrictions, and backwards compatibility with all prior save versions (`v1` & `v2`) remain fully preserved.

---

### Implemented Features

#### 1. Production Bundle Optimization & Real Loading Progress (`vite.config.js`, `src/game/assets/preloadManifest.js`, `src/game/scenes/PreloadScene.js`)
- **Vite Vendor Chunk Splitting (`vite.config.js`)**: Configured `build.rollupOptions.output.manualChunks(id)` to cleanly separate:
  - `vendor-phaser-*.js` (`1,481.73 kB` / `339.85 kB` gzip)
  - `vendor-react-dom-*.js` (`130.43 kB` / `41.79 kB` gzip)
  - `vendor-react-*.js` (`12.09 kB` / `4.53 kB` gzip)
  - Application bundle `index-*.js` reduced from `1,861.22 kB` down to **`245.80 kB`** (`62.14 kB` gzip) with zero Rollup circular dependency or chunk size warnings.
- **Pixel-Art Loading Progress Screen (`PreloadScene.js` & `preloadManifest.js`)**:
  - Added an ordered manifest (`PRELOAD_TASKS`) of all 8 real procedural asset generation tasks and pure clamped progress math (`computePreloadProgress`).
  - Upgraded `PreloadScene` with a crisp dark-indigo/amber pixel-art progress bar displaying live step labels (`Drawing Rocky...` -> `Mapping BPUT Campus...` -> `Crafting Hanuman Vatika Gardens...` -> `Ready!`) and accurate `0%` -> `100%` percentage before transitioning to `MainMenuScene`, with clean timer teardown on `shutdown`.

#### 2. Save & Scrapbook Backup / Restore (`src/game/systems/BackupManager.js`, `StoryManager.js`, `ScrapbookStorage.js`, `JournalModal.jsx`, `App.jsx`)
- **Unified Portable Export (`createBackupPayload`)**: Exports `format: 'our_little_world_backup'`, `backupVersion: 1`, `exportedAt`, full `story` progress (chapter, timePeriod, outfit, flags, quests, memories), and full `scrapbook` photo entries (`dataUrl`, `caption`, `attachedAt`) into one downloadable `.json` file (`our-little-world-backup-YYYY-MM-DD.json`).
- **Strict Validation & Safe Preview (`validateBackupInput`)**: Validates JSON syntax, root shape, format ID, supported backup version, chapter metadata, time period, flags/quests/memories structure, and every scrapbook photo's `data:image/` prefix before touching any existing local save.
- **Confirmed Restore (`applyBackupRestore`)**:
  - Inside **Journal -> `SAVE & DATA`**, clicking **`IMPORT BACKUP`** displays an explicit **Backup Preview** (Chapter, Time & Outfit, Memories count, Active/Completed Quests count, Personal Scrapbook Photo count, Export timestamp) with **`CONFIRM RESTORE`** and **`CANCEL`** buttons.
  - Restores story progress via `storyManager.importState()` (`our_little_world_save_v1`) and scrapbook photos via `scrapbookStorage.replaceAll()` (`our_little_world_scrapbook_v1`), preserving internal storage isolation while restoring photos seamlessly across devices.
  - Reloads the live Phaser campus world cleanly via `onRestoreBackup` in `App.jsx`.
  - Corrupted, empty, incomplete, or unsupported files show a clear inline error alert without ever modifying existing data.

#### 3. Cross-Device Code QA & Responsive Polish
Reviewed all 5 gameplay scenes (`CollegeScene`, `CupgsInteriorScene`, `CanteenInteriorScene`, `HimalayaInteriorScene`, `HanumanVatikaScene`), `MainMenuScene`, `MobileControls`, `InputManager`, `HUDSystem`, `JournalModal`, and `PhoneMessengerModal`, and fixed 3 subtle issues:
1. **Modal Input Guard on `[T]` (`MobileControls.js`)**: Guarded `handleToggleKey()` with `if (storyManager.isModalOpen()) return;` so typing `'t'` inside a Scrapbook photo caption input never toggles on-screen touch controls behind the Journal.
2. **Consistent Scene Shutdown Cleanup (`CupgsInteriorScene.js` & `CanteenInteriorScene.js`)**: Explicitly nulled `this.followAI` and `this.playerAnyaCollider` in `handleShutdown()` to match `CollegeScene` and `HanumanVatikaScene`.
3. **Narrow Phone Journal Tabs (`src/styles/index.css`)**: Added a `@media (max-width: 480px)` 2×2 grid layout for `.journal-tabs` so all 4 tabs (`QUESTS`, `MEMORIES`, `SCRAPBOOK`, `SAVE & DATA`) stay legible and comfortably tappable on narrow phone screens without clipping.

---

### Modified & Created Files (Milestone 11)

| File | Status | Description |
| :--- | :--- | :--- |
| `src/game/assets/preloadManifest.js` | **Created** | Ordered 8-task procedural asset manifest and pure clamped `computePreloadProgress()` helper. |
| `src/game/systems/BackupManager.js` | **Created** | Pure JSON backup export, strict schema validation, preview generator, and non-destructive restore engine. |
| `vite.config.js` | **Modified** | Added `manualChunks` splitting Phaser, React, and React DOM into separate cached vendor chunks. |
| `src/game/scenes/PreloadScene.js` | **Modified** | Added pixel-art loading progress bar stepping cleanly across all 8 real asset generation tasks. |
| `src/game/systems/StoryManager.js` | **Modified** | Added `importState()` for sanitized backup restoration while maintaining v1/v2 save compatibility. |
| `src/game/systems/ScrapbookStorage.js` | **Modified** | Added `replaceAll()` for isolated cross-device scrapbook photo restoration with quota error handling. |
| `src/components/JournalModal.jsx` | **Modified** | Added `EXPORT BACKUP` and `IMPORT BACKUP` UI with preview confirmation, cancel, and error reporting inside `SAVE & DATA`. |
| `src/App.jsx` | **Modified** | Unified `restartCampusFromState` for both `onResetWorld` and `onRestoreBackup` (stopping `MainMenuScene` & gameplay scenes cleanly). |
| `src/game/systems/MobileControls.js` | **Modified** | Guarded `[T]` hotkey with `storyManager.isModalOpen()`. |
| `src/game/scenes/CupgsInteriorScene.js` | **Modified** | Cleared `followAI` and `playerAnyaCollider` references in `handleShutdown()`. |
| `src/game/scenes/CanteenInteriorScene.js` | **Modified** | Cleared `followAI` and `playerAnyaCollider` references in `handleShutdown()`. |
| `src/styles/index.css` | **Modified** | Added Backup preview/error card styling and narrow-phone 2×2 responsive Journal tab grid. |
| `README.md` & `DEVELOPMENT_LOG.md` | **Updated** | Added complete installation, controls, backup/restore guide, manual QA checklist, and Milestone 11 logs. |

---

### Dependencies

- **Production**: `phaser@^3.90.0`, `react@^18.3.1`, `react-dom@^18.3.1`
- **Development**: `@vitejs/plugin-react@^4.3.4`, `vite@^6.0.1`

*(Zero new external dependencies added.)*

---

### Test Results & Verification (Milestone 11)

1. **Production Build (`npm run build`)**:
   - **Result**: Passed with **Exit code 0** (`70 modules transformed`, built in `9.06s`, zero warnings or circular dependency notices).
   - **Emitted Chunks Verified**:
     - `dist/assets/vendor-phaser-*.js`: `1,481.73 kB` (`339.85 kB` gzip)
     - `dist/assets/vendor-react-dom-*.js`: `130.43 kB` (`41.79 kB` gzip)
     - `dist/assets/vendor-react-*.js`: `12.09 kB` (`4.53 kB` gzip)
     - `dist/assets/index-*.js`: `245.80 kB` (`62.14 kB` gzip)
     - `dist/assets/index-*.css`: `16.03 kB` (`3.71 kB` gzip)
2. **Automated Final Regression Suite (Node.js ESM)**:
   - **Test 1 (Phaser/React/React-DOM Vendor Chunk Splitting)**: Verified all 4 expected chunks exist in `dist/assets/` with Phaser isolated (`~1447 kB` binary / `1481.73 kB` decimal) and application JS lean (`~240 kB` binary / `245.80 kB` decimal).
   - **Test 2 (Preload Progress Accuracy)**: Verified all 8 tasks in `PRELOAD_TASKS`, monotonic `0% -> 100%` progress steps, and boundary clamping.
   - **Test 3 (Chapter 1 -> 4 Progression, All 6 Memories, Export/Import Roundtrip & Photo Restore)**: Completed all 4 chapters (6 memories, 6 quests, formal outfit, 2 personal scrapbook photos with captions), exported JSON backup, restored onto a fresh empty device storage, verified all story state + both photos/captions restored intact, and confirmed story save & scrapbook remain stored in separate localStorage keys.
   - **Test 4 (Corrupted/Incomplete/Unsupported Backup Rejection)**: Tested 9 invalid backup payloads (empty, malformed JSON, array root, wrong format, unsupported future version `99`, missing story, missing chapter, invalid time period, non-`data:image/` photo URL) — all 9 rejected with clear error messages and byte-for-byte zero mutation of existing saves.
   - **Test 5 (Legacy Save Compatibility, Main Menu Continue/New Journey & Pure 6-Memory Replay)**: Verified legacy `v1` save detection/upgrade through Chapter 4, explicit reset returning to fresh New Journey mode, and byte-for-byte side-effect-free replay across all 6 memories.
3. **Browser / Mobile Visual QA Status**:
   - Automated Chrome DevTools visual inspection remains unavailable on this machine (`DevToolsActivePort` not enabled). Visual rendering, touch ergonomics, and audio playback have **not** been tested by an automated browser agent.

---

### Manual Cross-Device QA Checklist (Desktop & Mobile Browser)

Run `npm run dev` (or `npm run build && npm run preview`) and open `http://localhost:3000` (or `http://localhost:4173` for preview) to verify visually:

- [ ] **Preload & Main Menu**: Confirm pixel-art loading bar steps smoothly `0% -> 100%` into `MainMenuScene`. Confirm `NEW JOURNEY` starts fresh on an empty browser, and once saved, `CONTINUE` appears first while `NEW JOURNEY` prompts `CONFIRM RESET / CANCEL`.
- [ ] **Desktop & Mobile Controls**: Verify `WASD`/Arrows + `E`/`J`/`F`/`M`/`N`/`T` on desktop; verify D-pad + `[E]` button auto-appear on narrow viewports/touch devices and hide cleanly during dialogue, Journal, and `NightLine` phone scenes.
- [ ] **All 5 Locations & Transitions**: Enter and exit **CUPGS** (verify Classroom A front/back bench seating), **BPUT Canteen** (verify subtle chatter bubbles), **Himalaya Hall** (verify wardrobe outfit switch, rest-at-bed time cycle, sealed Ganga Hall door), **BPUT Campus** (verify morning/afternoon/evening lighting, evening lamp glows, Ganga Hall restriction), and **Hanuman Vatika** (verify respectful garden visuals, peaceful atmosphere spots, Memory 6 unlock).
- [ ] **Walk-Together Mode (`[F]`)**: After June 5, 2023, enable Walk-Together, walk across BPUT Park, CUPGS, and BPUT Canteen, and walk toward Ganga/Himalaya Hall to verify Anya stops respectfully outside the restricted hostel boundary.
- [ ] **Journal, Scrapbook & Backup**: On narrow mobile width (`<= 480px`), verify the 2×2 Journal tabs, attach a real photo + caption in `SCRAPBOOK` (confirm typing `'t'` does not toggle mobile controls), replay any memory in `MEMORIES`, then `EXPORT BACKUP` and `IMPORT BACKUP` in `SAVE & DATA` (checking preview confirmation, Cancel, and invalid file rejection).

---

### Unresolved Bugs / Known Limitations
- **No automated visual/touch browser tests**: Manual browser verification using the checklist above is required because Chrome remote debugging is not active in this environment.
- **Browser `localStorage` photo quota**: Attaching multiple large photos may approach browser storage quotas (~5 MB on some mobile browsers); client-side JPEG downscaling (`640px` max edge) mitigates this, and quota failures degrade gracefully without losing story saves.

---

### Exact Run Commands

```powershell
# Navigate to project root
cd C:\Users\spyan\.gemini\antigravity\scratch\our-little-world

# Install dependencies
npm install

# Run development server (http://localhost:3000)
npm run dev

# Build optimized production bundle (dist/)
npm run build

# Preview production bundle locally (http://localhost:4173)
npm run preview
```

---

### Next Recommended Milestone: Milestone 12 — Deployment & Packaging (Static Hosting / PWA)
1. **Static Web Deployment Setup**: Configure clean relative/subpath Vite base handling and deploy to static hosting (e.g. GitHub Pages, Netlify, or Vercel) so Rocky & Anya can open and play on any phone or laptop via a link.
2. **Optional Progressive Web App (PWA) Support**: Add a lightweight web app manifest (`manifest.webmanifest`) and pixel-art app icons so the game can be added to a phone's home screen in full-screen landscape mode.
3. **Future Story Chapters (Chapter 5+)**: Extend `src/data/storyChapter*.js`, `memoryReplay.js`, and `RELATIONSHIP_TIMELINE_ENTRIES` cleanly whenever additional real memories are ready to add.

---

## Milestone 10: Campus Walk-Together, Hanuman Vatika First Date & Relationship Scrapbook (Completed)

### Character Roles & World Integrity (Preserved)
- **Rocky (Main Playable Character)** & **Anya (NPC)**: Rocky remains the sole player-controlled protagonist; Anya remains an NPC following either her normal `NPCScheduleSystem` routine or `FollowPathAI` when Walk-Together Mode is enabled post-June 5, 2023.
- **Historical Campus & Hostel Restrictions**: Ganga Hall (girls' hostel) and Himalaya Hall (boys' hostel) remain strictly separated; Anya never enters Himalaya Hall and `FollowPathAI` explicitly stops outside the restricted hostel perimeter (`BPUT_RESTRICTED_FOLLOW_ZONES`).

---

### Implemented Features

#### 1. Campus Walk-Together Mode (`src/game/systems/FollowPathAI.js`, `StoryManager.js`, `Anya.js`)
- **Strict Story Gate**: Unlocked ONLY when `relationship_official === true` (after completing Chapter 3: June 5, 2023).
- **Toggle Controls**: Players can start or end Campus Walk-Together Mode by talking to **Anya**, pressing **`[F]`**, or clicking the **`Walk Together: ON/OFF`** pill inside the Journal status bar (`HUDSystem` shows `| [F] End Walk` when active).
- **Follow-Path AI & Safety**:
  - Uses a breadcrumb trail (`FollowPathAI`) with comfortable trailing distance (`38px`), directional walking/idle animations, and axis-separated obstacle slide steering paired with Arcade Physics colliders against walls/buildings.
  - Works seamlessly across **BPUT Campus (BPUT Park)**, **CUPGS**, and **BPUT Canteen**.
  - Explicitly guards `BPUT_RESTRICTED_FOLLOW_ZONES` (covering Ganga Hall & Himalaya Hall) so Anya pauses respectfully outside the hostel complex and never enters restricted hostel areas.
  - When Walk-Together Mode is inactive, `NPCScheduleSystem` preserves Anya's exact time-based campus schedule.

#### 2. Chapter 4 — The First Date at Hanuman Vatika (`src/data/storyChapter4.js`, `HanumanVatikaMap.js`, `HanumanVatikaScene.js`)
- **Auto-Unlock & Save Compatibility**: Unlocks automatically after Chapter 3 completes (`completeChapter3June5Proposal` calls `ensureChapter4Unlocked`), and upgrades existing Milestone 9 saves on load without losing any prior memories, quests, flags, or outfits.
- **Respectful, Peaceful Pixel-Art Environment**:
  - Added 11 procedural pixel-art assets via `generateHanumanVatikaAssets()` in `assetGenerator.js`: warm sandstone paths, manicured garden grass, temple garden walls, marigold toran entrance arch, tiered saffron-ochre Hanuman Shrine pavilion, Puja offering mandap, brass diya oil-lamp stands (with evening glow halos), marigold beds, serene lotus pond, stone garden benches, and sacred shade trees.
  - Explorable `28 x 22` tile (`896 x 704 px`) `HanumanVatikaScene` accessible from **BPUT Main Gate** or by inviting **Anya** on campus once Chapter 3 is complete. Anya walks peacefully beside Rocky via `FollowPathAI`.
- **Strict Factual Faithfulness**:
  - Grounded strictly in the real facts: Rocky and Anya's **first date** at **Hanuman Vatika** in the context of **Hanuman Puja**, with **date not specified** and no fabricated funny incident, romantic gesture, or invented conversation.
  - All optional environmental inspections (`Main Shrine Courtyard`, `Hanuman Puja Pavilion`, `Quiet Lotus Pond`, `Marigold Garden Bed`) are explicitly labelled `(Peaceful Atmosphere)` rather than historical claims.
  - After exploring 2 quiet spots, pausing at the **Quiet Garden Bench** records **Memory 6: First Date at Hanuman Vatika (`mem_6_hanuman_vatika`)** and completes `q_ch4_hanuman_vatika`.

#### 3. Journal Relationship Scrapbook & Timeline (`src/components/JournalModal.jsx`, `src/data/memoryReplay.js`, `src/game/systems/ScrapbookStorage.js`)
- Added a dedicated **`SCRAPBOOK`** tab inside the pixel-art Journal alongside `QUESTS`, `MEMORIES`, and `SAVE & DATA`.
- **Relationship Timeline**: Clearly separates **`CONFIRMED DATE`** badges (warm gold) from **`UNDATED MEMORY`** badges (soft lavender):
  - **December 6, 2022** *(Confirmed Date)* — BEE Notes & Stickers
  - **December 11, 2022** *(Confirmed Date)* — The Midnight Proposal
  - **June 5, 2023** *(Confirmed Date)* — Official Relationship Beginning
  - **Date not specified** *(Undated Memory)* — Hanuman Vatika — First Date
- **Optional Personal Photo Scrapbook**: 4 optional user photo slots (`ScrapbookStorage.js`, stored separately in `our_little_world_scrapbook_v1`) allowing players to attach their own real couple photographs via `<input type="file" accept="image/*" />` with client-side resizing, optional captions, and remove/replace buttons. Zero fake photographs or synthetic portraits are generated.
- **Side-Effect-Free Memory Replay (`6 / 6` Memories)**: Added Chapter 4 / Memory 6 to the Journal `MEMORIES` tab and `buildReadOnlyReplayPages()` so all 6 memories replay cleanly without modifying state or awarding duplicate rewards.

#### 4. Main Menu Continue / New Journey & Save Protection (`src/game/scenes/MainMenuScene.js`, `StoryManager.js`)
- Added `storyManager.hasSavedGame()` checking for valid persisted progress without modifying existing saves.
- When an existing save is detected, `MainMenuScene` displays a subtle save summary (`Saved: Chapter X — Title • Y/6 Memories`) and offers **`CONTINUE`** (selected by default) and **`NEW JOURNEY`**.
- Selecting **`NEW JOURNEY`** when a save exists never overwrites immediately — it opens an inline confirmation overlay defaulting safely to **`CANCEL`** (`CONFIRM RESET` vs `CANCEL`), protecting existing progress from accidental overwrite.
- Preserves compatibility with all previous save schemas (`v1` and `v2` saves from Milestones 6–9).

---

### Modified & Created Files (Milestone 10)

| File | Status | Description |
| :--- | :--- | :--- |
| `src/game/systems/FollowPathAI.js` | **Created** | Breadcrumb follow-path AI with obstacle sliding and `BPUT_RESTRICTED_FOLLOW_ZONES` hostel restriction guard. |
| `src/data/storyChapter4.js` | **Created** | Chapter 4 metadata, Memory 6 (`mem_6_hanuman_vatika`), Quest `q_ch4_hanuman_vatika`, spot tracking, and grounded reflection dialogue. |
| `src/game/world/HanumanVatikaMap.js` | **Created** | Peaceful `28x22` tile Hanuman Vatika garden & shrine map with `(Peaceful Atmosphere)` interactables and evening diya positions. |
| `src/game/scenes/HanumanVatikaScene.js` | **Created** | Explorable Hanuman Vatika Phaser scene with Rocky + Anya `FollowPathAI`, atmosphere, leaves, and clean campus return. |
| `src/game/systems/ScrapbookStorage.js` | **Created** | Isolated localStorage persistence for optional user-attached couple photographs & captions (zero fake portraits). |
| `src/game/assets/assetGenerator.js` | **Modified** | Added `generateHanumanVatikaAssets()` with 11 respectful temple-garden pixel-art textures. |
| `src/game/scenes/PreloadScene.js` | **Modified** | Registered `generateHanumanVatikaAssets(this)` during preload. |
| `src/game/config/gameConfig.js` | **Modified** | Registered `HanumanVatikaScene` in the Phaser scene list. |
| `src/game/systems/StoryManager.js` | **Modified** | Added Walk-Together state (`isWalkTogetherUnlocked`, `isWalkTogetherActive`, `setWalkTogether`, `toggleWalkTogether`) and `hasSavedGame()`. |
| `src/game/systems/InteractionSystem.js` | **Modified** | Added `choice.transition` support so dialogue choices can trigger smooth scene transitions (e.g. traveling to Hanuman Vatika). |
| `src/game/world/bputCampusData.js` | **Modified** | Upgraded `main_gate` with travel choice to `HanumanVatikaScene` once Chapter 3 is complete. |
| `src/game/world/BPUTCampusMap.js` | **Modified** | Forwarded `getDialogue` on interactable nodes and tracked `obstacleRects` for `FollowPathAI`. |
| `src/game/world/CupgsInteriorMap.js` | **Modified** | Recorded `obstacleRects` for indoor `FollowPathAI` avoidance. |
| `src/game/world/CanteenInteriorMap.js` | **Modified** | Recorded `obstacleRects` for indoor `FollowPathAI` avoidance. |
| `src/game/entities/Anya.js` | **Modified** | Added Walk-Together start/end dialogue options (post June 5, 2023), Hanuman Vatika travel option, and calm Hanuman Vatika scene context. |
| `src/game/scenes/CollegeScene.js` | **Modified** | Added Walk-Together spawning/follow AI with hostel restriction guard, `[F]` hotkey, and `ensureChapter4Unlocked()`. |
| `src/game/scenes/CupgsInteriorScene.js` | **Modified** | Added Walk-Together spawning/follow AI and `[F]` hotkey while preserving schedule when inactive. |
| `src/game/scenes/CanteenInteriorScene.js` | **Modified** | Added Walk-Together spawning/follow AI and `[F]` hotkey while preserving schedule when inactive. |
| `src/game/scenes/HimalayaInteriorScene.js` | **Modified** | Added `ensureChapter4Unlocked()` (Anya remains excluded from boys' hostel). |
| `src/game/scenes/MainMenuScene.js` | **Modified** | Implemented `Continue` vs `New Journey` menu with save summary and explicit overwrite confirmation modal. |
| `src/game/systems/HUDSystem.js` | **Modified** | Added `[F] End Walk` hint when walking together and Chapter 4 completion status. |
| `src/data/storyChapter3.js` | **Modified** | Calls `ensureChapter4Unlocked(story)` when Chapter 3 completes. |
| `src/data/memoryReplay.js` | **Modified** | Added Memory 6 (`mem_6_hanuman_vatika`) replay support (6 total) and `RELATIONSHIP_TIMELINE_ENTRIES` distinguishing confirmed vs undated memories. |
| `src/components/JournalModal.jsx` | **Modified** | Added `SCRAPBOOK` tab (Relationship Timeline + Optional Photo Gallery), Chapter 4 / Memory 6 section, and Walk-Together status pill. |
| `src/App.jsx` | **Modified** | Included `HanumanVatikaScene` in `handleResetWorld` cleanup list. |
| `src/styles/index.css` | **Modified** | Added responsive pixel-art styles for Relationship Timeline, Scrapbook Photo Gallery, undated badges, and mobile single-column grid. |
| `DEVELOPMENT_LOG.md` & `README.md` | **Updated** | Logged Milestone 10 features, files changed, test results, limitations, and Milestone 11 recommendations. |

---

### Dependencies

- **Production**: `phaser@^3.90.0`, `react@^18.3.1`, `react-dom@^18.3.1`
- **Development**: `@vitejs/plugin-react@^4.3.4`, `vite@^6.0.1`

*(Zero new external dependencies added.)*

---

### Test Results & Verification (Milestone 10)

1. **Production Build (`npm run build`)**:
   - **Result**: Passed with **Exit code 0** (`68 modules transformed`, built in `8.85s`, zero syntax or bundling errors).
2. **Automated Milestone 10 Verification Suite (Node.js ESM)**:
   - **Test 1 (Walk-Together Gate, Follow-Path AI, Colliders & Restricted Hostels)**: Verified walk mode cannot activate before `relationship_official === true`, verified toggle & normal `NPCScheduleSystem` fallback when inactive, verified `computeFollowStep` comfortable distance stop, obstacle axis-slide steering, and strict `pausedAtBoundary === true` stop at `BPUT_RESTRICTED_FOLLOW_ZONES` (Ganga/Himalaya Hall).
   - **Test 2 (Chapter 4 Unlock, Hanuman Vatika & Historical Faithfulness)**: Verified Chapter 1 -> 2 -> 3 -> 4 auto-unlock, verified `main_gate` transition choice to `HanumanVatikaScene`, verified visiting 2 peaceful spots unlocks the Quiet Garden Bench reflection and Memory 6 (`mem_6_hanuman_vatika`), and verified zero fabricated historical dates or incidents (every optional spot explicitly labelled `(Peaceful Atmosphere)` and Memory 6 marked `Date not specified`).
   - **Test 3 (Timeline, Optional Photo Storage & Pure 6-Memory Replay)**: Verified `RELATIONSHIP_TIMELINE_ENTRIES` distinguishes 3 confirmed dates (`December 6, 2022`, `December 11, 2022`, `June 5, 2023`) from 1 undated entry (`Date not specified` — Hanuman Vatika), verified `ScrapbookStorage` starts empty (zero fake portraits), accepts valid user images & captions, rejects invalid URLs, and verified byte-for-byte side-effect-free replay across all 6 memories.
   - **Test 4 (Main Menu Continue / New Journey & Save Compatibility)**: Verified `hasSavedGame()` detection on fresh vs saved storage, verified Milestone 9 save upgrades seamlessly to Chapter 4 preserving formal outfit & all 5 prior memories, verified legacy `v1` saves load cleanly, and verified `reset()` clears save and walk state.
3. **Browser / Mobile Visual QA Status**:
   - Vite dev server is running at `http://127.0.0.1:3000/`.
   - Automated Chrome visual inspection remains unavailable on this machine (Chrome remote debugging `DevToolsActivePort` is not enabled). Visual rendering of the `MainMenuScene` Continue/New Journey buttons & confirmation modal, Hanuman Vatika pixel-art temple garden sprites, live `FollowPathAI` smoothness around campus corners, and mobile responsiveness of the Journal Scrapbook photo grid have **not** been visually inspected by the browser agent and should be verified directly at `http://localhost:3000`.

---

### Known Limitations
- **Live Browser & Mobile Visual QA**: Visual inspection of Hanuman Vatika aesthetics, Main Menu button alignment on narrow mobile screens, and Scrapbook image upload flow could not be run via automated Chrome DevTools in this environment and requires manual verification in a desktop/mobile browser.
- **Production Bundle Chunking**: Vite reports the standard `>500 kB` chunk warning because Phaser 3 is bundled into the main JS chunk (`~445 kB` gzipped); splitting Phaser via `manualChunks` in `vite.config.js` can optimize initial load in the next polish pass.

---

### Exact Run Commands

```powershell
# Navigate to the project root
cd C:\Users\spyan\.gemini\antigravity\scratch\our-little-world

# Install dependencies (if needed)
npm install

# Start the development server
npm run dev

# Create a production build
npm run build
```

Open **`http://localhost:3000`** in your browser.
- **Main Menu**: `W/S` or Arrows + `Enter`/`Space`/Click to **Continue** saved progress or start a confirmed **New Journey**
- **`WASD` / Arrow Keys** (or on-screen D-pad): Move Rocky
- **`E`** (or on-screen `[E]` button): Talk to Anya, inspect objects, rest at Rocky's bed, switch outfits at Rocky's wardrobe, travel from BPUT Main Gate to Hanuman Vatika (Chapter 4), or enter/exit buildings
- **`F`** (or talk to Anya / Journal pill): Toggle **Campus Walk-Together Mode** (unlocked after June 5, 2023)
- **`J`** (or top-center **`JOURNAL [J]`** button): Open/close Journal (Quests, Memories & Replay for Chapters 1–4, Relationship Timeline & Personal Photo Scrapbook, Save & Reset)
- **`M`**: Toggle BPUT campus minimap | **`N`**: Toggle SFX & ambient soundscapes | **`T`**: Toggle mobile controls on desktop

---

### Next Recommended Milestone: Milestone 11 — Release Polish, Bundle Splitting & Optional Export/Backup
1. **Production Performance & Vite Bundle Optimization**:
   - Configure `build.rollupOptions.output.manualChunks` in `vite.config.js` to separate Phaser 3 and React into dedicated cached vendor chunks and add a lightweight loading progress bar in `PreloadScene`.
2. **Save & Scrapbook JSON Backup / Restore**:
   - Add optional **Export Save / Import Save** buttons in the Journal `SAVE & DATA` tab so players can back up their chapters, memories, and personal photo scrapbook across devices.
3. **Cross-Device Visual & Touch QA Pass**:
   - Perform live desktop and mobile browser walkthroughs across all 5 playable locations (`CollegeScene`, `CupgsInteriorScene`, `CanteenInteriorScene`, `HimalayaInteriorScene`, `HanumanVatikaScene`) and all 4 chapters.

---

## Milestone 9: Ambient Campus Life, Soundscapes & Chapter 3 — June 5, 2023 (Completed)

### Character Roles & World Integrity (Preserved)
- **Rocky (Main Playable Character)** & **Anya (NPC)**: Rocky remains the sole player-controlled protagonist; Anya remains the key story NPC with scheduled campus placements.
- **Historical Campus & Hostel Restrictions**: All BPUT campus landmarks, enterable interiors (CUPGS, BPUT Canteen, Himalaya Hall), permanently sealed Ganga–Himalaya connecting doors, and Ganga Hall entry restrictions are preserved.

---

### Implemented Features

#### 1. Ambient Campus Life (`src/game/systems/AmbientNPCSpawner.js` & `src/game/assets/assetGenerator.js`)
- Generated 6 lightweight, muted-palette 4-direction pixel-art background student spritesheets (`bg_student_f1..f3`, `bg_student_m1..m3`) via `generateBackgroundStudentTextures()` in `PreloadScene.js`, keeping Rocky and Anya visually unmistakable.
- Created modular `AmbientNPCSpawner.js` with pure, data-driven per-scene placements (`AMBIENT_STUDENT_PLACEMENTS`):
  - **CUPGS Classroom A (`CupgsInteriorScene`)**: Recreates the exact Chapter 1 classroom seating arrangement — **Anya with 3 friends on the front bench row** (`classA_anya_bench`) and **Rocky's 2 friends on the bench behind** (`classA_rocky_bench`, leaving the middle spot open for Rocky), plus 1 student in Classroom B and 1 at the west corridor bench.
  - **BPUT Canteen (`CanteenInteriorScene`)**: 3 students at dining tables (clear of Anya's west table) with subtle periodic ambient canteen chatter bubbles (`"Chai is hot today."`, `"Samosa break?"`, etc.).
  - **BPUT Campus (`CollegeScene`)**: 5 students along wide plazas and BPUT Park east lawn (well clear of roads, doorways, and Anya) with quiet ambient campus chatter.
  - **Himalaya Hall (`HimalayaInteriorScene`)**: 1 hostel student studying quietly in the Common Room, keeping Rocky's personal hostel room private and corridors clear.
- **Zero Collisions, Zero Duplication, Zero Story Interference**: Background students have zero invented names or personal backstories, use no blocking physics colliders against Rocky, are excluded from `InteractionSystem` NPC targeting (never stealing `[E]` priority from Anya), and destroy all sprites, tweens, and timers cleanly on scene shutdown.

#### 2. Procedural Web Audio Soundscape Polish (`src/game/systems/AudioSystem.js` & `src/game/systems/AtmosphereSystem.js`)
- Extended `AudioSystem` with low-volume procedural Web Audio ambience (`startAmbience(period, { mode })`, `stopAmbience()`) using zero external audio files or copyrighted music:
  - **Morning**: Soft filtered-noise gentle breeze + occasional quiet 2–3 note procedural birdsong chirps.
  - **Afternoon**: Light warm campus air bed + occasional distant campus activity swell.
  - **Evening**: Soft rhythmic procedural cricket chirps.
  - **Indoor Attenuation**: Automatically scales ambience down (`0.42x`) inside interiors (`CUPGS`, `BPUT Canteen`, `Himalaya Hall`).
- Added `playPhoneNotification()`: gentle two-tone warm chime played in `PhoneMessengerModal` when phone sessions open or Anya's replies arrive.
- **Mute & Scene Lifecycle**: Fully respects the `[N]` mute toggle (immediately stopping active ambient nodes/timers when muted and resuming desired ambience when unmuted) and connects to `AtmosphereSystem` so ambience automatically syncs with time changes and cleans up on every scene shutdown.

#### 3. Chapter 3 — June 5, 2023 (`src/data/storyChapter3.js`, `src/components/PhoneMessengerModal.jsx`)
- **Seamless Unlock & Save Compatibility**: Auto-unlocks upon completing Chapter 2 (`completeChapter2MidnightProposal` calls `ensureChapter3Unlocked`) and seamlessly upgrades existing Milestone 8 completed saves on scene/Journal load without losing any prior memories, quests, flags, or outfits.
- **Playable Campus Lead-In**: Quest `q_ch3_june5_proposal` guides Rocky to meet Anya on campus (`CUPGS`, `BPUT Park`, or `BPUT Canteen`) for a warm, understated conversation (`buildChapter3LeadInDialogue`), marking Objective 1 complete and inviting Rocky to open Anya's message either at **Rocky's Study Desk** in Himalaya Hall or by speaking with **Anya** again.
- **Original Interactive Proposal Scene (`NightLine` — `june5_proposal`)**:
  - Generalized `PhoneMessengerModal.jsx` with a warm rose-amber theme (`.is-june5`) and `JUNE 5, 2023` header.
  - **Grounded Real Memory (`JUNE5_PROPOSAL_STAGES`)**: Anya initiates the proposal, tells Rocky she knows she likes him and asks whether he would get into a relationship with her (using heartfelt narrative summaries rather than fabricated verbatim quotes); Rocky responds warmly through interactive choices; and the closing reflection (`June 5, 2023 — Official Beginning`) clearly marks **June 5, 2023** as the date their relationship officially begins.
  - Unlocks **Memory 5: June 5, 2023 (`mem_5_june5_relationship`)**, completes `q_ch3_june5_proposal`, and sets `chapter_3_completed = true`, `relationship_official = true`, and `relationship_start_date = '2023-06-05'`.
- **Post-Chapter-3 Campus Dialogue**: Added a warm, grounded conditional line in `Anya.js` acknowledging June 5, 2023 without inventing extra milestones.

#### 4. Journal & Side-Effect-Free Memory Replay (`src/components/JournalModal.jsx`, `src/data/memoryReplay.js`)
- Added **Chapter 3 — June 5, 2023** and **Memory 5** to the Journal (`Memories: X / 5`).
- Wired `REPLAY MEMORY` on Memory 5 to open `PhoneMessengerModal` (`june5_proposal`, `{ replay: true }`) with the `REPLAY MODE — Progress Unchanged` banner, guaranteeing zero mutations to `StoryManager` state or `localStorage`.

---

### Modified & Created Files (Milestone 9)

| File | Status | Description |
| :--- | :--- | :--- |
| `src/game/systems/AmbientNPCSpawner.js` | **Created** | Non-blocking ambient student spawner, Chapter 1 Classroom A seating arrangement, subtle canteen/campus chatter bubbles, and clean shutdown teardown. |
| `src/data/storyChapter3.js` | **Created** | Modular Chapter 3 metadata, Memory 5 (`mem_5_june5_relationship`), Quest `q_ch3_june5_proposal`, campus lead-in dialogue, 4-stage June 5 proposal flow, and unlock/completion helpers. |
| `src/game/assets/assetGenerator.js` | **Modified** | Added `generateBackgroundStudentTextures()` creating 6 muted-palette 4-direction student spritesheets (`bg_student_f1..f3`, `bg_student_m1..m3`). |
| `src/game/scenes/PreloadScene.js` | **Modified** | Registered `generateBackgroundStudentTextures(this)` during preload. |
| `src/game/systems/AudioSystem.js` | **Modified** | Added procedural Morning/Afternoon/Evening ambience, `playPhoneNotification()` chime, mute-aware suspend/resume, and clean audio teardown. |
| `src/game/systems/AtmosphereSystem.js` | **Modified** | Connected time-of-day ambience start/switch to `applyTimePeriod()` and clean `stopAmbience()` to `destroy()`. |
| `src/data/storyChapter2.js` | **Modified** | Calls `ensureChapter3Unlocked(story)` when Chapter 2 completes. |
| `src/data/memoryReplay.js` | **Modified** | Added `CHAPTER_3_MEMORIES.june5Relationship` (`replayType: 'phone_june5'`) to `ALL_STORY_MEMORIES` (5 total). |
| `src/components/PhoneMessengerModal.jsx` | **Modified** | Generalized to support both `midnight_proposal` (Dec 11, 2022) and `june5_proposal` (June 5, 2023) with soft phone chime and read-only replay safety. |
| `src/components/JournalModal.jsx` | **Modified** | Added Chapter 3 unlock guard, Chapter 3 Memories section (Memory 5 + Replay), and Chapter 3 completion status. |
| `src/game/entities/Anya.js` | **Modified** | Wired Chapter 3 campus lead-in, June 5 message prompt, and post-Chapter-3 conditional campus line. |
| `src/game/world/HimalayaInteriorMap.js` | **Modified** | Enabled `rocky_desk` to trigger the June 5, 2023 phone scene after the Chapter 3 campus lead-in. |
| `src/game/systems/HUDSystem.js` | **Modified** | Added Chapter 3 completion message in the HUD quest pill. |
| `src/game/scenes/CollegeScene.js` | **Modified** | Added `ensureChapter3Unlocked()` and `AmbientNPCSpawner` lifecycle (create + shutdown cleanup). |
| `src/game/scenes/CupgsInteriorScene.js` | **Modified** | Added `AmbientNPCSpawner` lifecycle recreating Chapter 1 Classroom A seating + cleanup. |
| `src/game/scenes/CanteenInteriorScene.js` | **Modified** | Added `AmbientNPCSpawner` lifecycle with subtle canteen chatter + cleanup. |
| `src/game/scenes/HimalayaInteriorScene.js` | **Modified** | Added `ensureChapter3Unlocked()` and Common Room `AmbientNPCSpawner` lifecycle + cleanup. |
| `src/styles/index.css` | **Modified** | Added warm rose-amber `.phone-device.is-june5` theme styling for the June 5, 2023 scene. |
| `DEVELOPMENT_LOG.md` & `README.md` | **Updated** | Recorded Milestone 9 features, files changed, automated test results, limitations, and Milestone 10 recommendations. |

---

### Dependencies

- **Production**: `phaser@^3.90.0`, `react@^18.3.1`, `react-dom@^18.3.1`
- **Development**: `@vitejs/plugin-react@^4.3.4`, `vite@^6.0.1`

*(Zero new external dependencies added.)*

---

### Test Results & Verification (Milestone 9)

1. **Production Build (`npm run build`)**:
   - **Result**: Passed with **Exit code 0** (`63 modules transformed`, built in `8.81s`, zero syntax or bundling errors).
2. **Automated Milestone 9 Verification Suite (Node.js ESM)**:
   - **Test 1 (Chapter Unlock Progression 1 -> 2 -> 3 & Save Compatibility)**: Verified fresh progression from Chapter 1 -> Chapter 2 -> Chapter 3 (`CHAPTER_3_META` + `q_ch3_june5_proposal`), and verified an existing Milestone 8 save (Chapter 2 completed, formal outfit, 4 memories) upgrades cleanly to Chapter 3 with zero lost progress.
   - **Test 2 (June 5, 2023 Proposal, Memory 5 Unlock & Quest Completion)**: Verified pre-lead-in desk hint, Chapter 3 campus lead-in (`ch3_leadin_done = true`, Objective 0 done), both post-lead-in phone triggers (Himalaya Hall desk & Anya), grounded June 5, 2023 content without invented quotes/WhatsApp branding, Memory 5 unlock (`mem_5_june5_relationship`), `relationship_official = true`, `relationship_start_date = '2023-06-05'`, and 5/5 memories + 5/5 completed quests surviving a full save/load roundtrip.
   - **Test 3 (Side-Effect-Free Memory Replay — All 5 Memories)**: Replayed Memories 1–3 through choice branches and opened/closed Memories 4 & 5 in `replay: true` mode; confirmed `StoryManager.state` and `localStorage` JSON remained byte-for-byte identical.
   - **Test 4 (Procedural Audio Ambience, Phone Chime, Mute Toggle & Cleanup)**: Tested `AudioSystem` against a mock Web Audio `AudioContext` across Morning/Afternoon/Evening & indoor/outdoor modes, confirmed `playPhoneNotification()` schedules 2 soft tones, confirmed `toggleMute()` immediately stops active ambient nodes & blocks SFX until unmuted, and confirmed `AtmosphereSystem.destroy()` stops & disconnects ambience cleanly on scene shutdown.
   - **Test 5 (Ambient Campus Life, Seating Accuracy & Collision Safety)**: Verified CUPGS Classroom A has 3 friends on Anya's front bench row and 2 friends on Rocky's back bench row with Anya's & Rocky's spots clear, verified zero invented character names, verified `blocksPlayer === false` and safe clearance from all doorways/spawns/Anya across all 4 scenes, verified Rocky's personal hostel room remains private, and verified full sprite/tween/timer cleanup on scene transitions.
3. **Browser / Mobile Visual & Audio Inspection Status**:
   - Vite dev server is running cleanly at `http://127.0.0.1:3000/`.
   - Automated Chrome visual inspection remains unavailable on this machine (Chrome remote debugging `DevToolsActivePort` is not enabled). Live Web Audio soundscape balance (morning birdsong, afternoon air, evening crickets, phone chime), ambient chatter bubble legibility, background student sprite rendering, and mobile touch layout have **not** been visually/audibly verified by the browser agent and should be tested directly at `http://localhost:3000`.

---

### Known Limitations
- **Live Browser Audio & Visual QA**: Procedural Web Audio loudness/tone balance and mobile responsive layout could not be audited via automated Chrome DevTools in this environment and should be checked directly in a desktop/mobile browser.
- **Post-Chapter-3 Story Content**: Chapters 4+ are not yet authored; the modular `storyChapter*.js`, `PhoneMessengerModal`, `memoryReplay.js`, and `JournalModal` systems are ready to extend cleanly whenever additional memories are provided.

---

### Exact Run Commands

```powershell
# Navigate to the project root
cd C:\Users\spyan\.gemini\antigravity\scratch\our-little-world

# Install dependencies (if needed)
npm install

# Start the development server
npm run dev

# Create a production build
npm run build
```

Open **`http://localhost:3000`** in your browser.
- **`WASD` / Arrow Keys** (or on-screen D-pad): Move Rocky
- **`E`** (or on-screen `[E]` button): Talk to Anya, inspect objects, rest at Rocky's bed in Himalaya Hall, switch outfits at Rocky's wardrobe, check Rocky's desk & phone, or enter/exit CUPGS, BPUT Canteen, and Himalaya Hall
- **`J`** (or top-center **`JOURNAL [J]`** button): Open/close the Journal (Quests, Memories & Memory Replay for Chapters 1–3, Save & Reset Progress)
- **`1` / `2` / `Enter` / `Esc`** (or click/tap): Navigate choices inside the `NightLine` messaging UI
- **`M`**: Toggle BPUT campus minimap | **`N`**: Toggle SFX & ambient soundscapes | **`T`**: Toggle mobile controls on desktop

---

### Next Recommended Milestone: Milestone 10 — Interactive Campus Activities, Photo/Memory Scrapbook Polish & Release Readiness
1. **Campus Walk-Together Mode (Post-Chapter 3)**:
   - After June 5, 2023 (`relationship_official === true`), allow Rocky to invite Anya to walk together around BPUT Park, CUPGS, and BPUT Canteen with simple follow-path AI that respects all colliders and historical Ganga Hall restrictions.
2. **Scrapbook & Title Screen Polish**:
   - Add a pixel-art timeline view inside the Journal (`Memories` timeline highlighting key recorded dates: Dec 6, 2022 -> Dec 11, 2022 -> June 5, 2023) and a "Continue" vs "New Journey" indicator on `MainMenuScene` when an existing save is detected.
3. **Manual Cross-Device QA & Production Bundle Optimization**:
   - Split Phaser into a separate Vite `manualChunks` vendor bundle to eliminate the >500 kB chunk warning and perform live desktop + mobile browser visual & audio tuning.

---

## Milestone 8: Dynamic Atmosphere, Memory Replay & Chapter 2 — The Midnight Proposal (Completed)

### Character Roles & World Integrity (Preserved)
- **Rocky (Main Playable Character)** & **Anya (NPC)**: Roles, pixel-art proportions, animations, outfit switching, and campus geography remain intact.
- **Historical Campus & Hostel Restrictions**: All BPUT campus landmarks, enterable interiors (CUPGS, BPUT Canteen, Himalaya Hall), permanently sealed Ganga–Himalaya connecting doors, and Ganga Hall entry restrictions are preserved.

---

### Implemented Features

#### 1. Dynamic Time-of-Day Atmosphere (`src/game/systems/AtmosphereSystem.js` & `src/game/world/BPUTCampusMap.js`)
- Connected `AtmosphereSystem` directly to `StoryManager.getTimePeriod()` (`morning` / `afternoon` / `evening`) with live event subscription (`'time'` & `'reset'`).
- **Pure Preset Engine (`getAtmospherePreset`)**:
  - **Morning**: Crisp, warm pale-sunlight wash (`0xfff6d6` outdoor / `0xfff8e0` indoor) with morning sun glow and soft window sunbeams.
  - **Afternoon**: Golden sunlight wash (`0xffbe6b` outdoor / `0xffd79e` indoor) with warm sun glow and golden window rays.
  - **Evening**: Darker dusk surroundings (`0x1b1538` outdoor / `0x1e1836` indoor) with subtle warm amber horizon glow and softly pulsing golden halos around all **12 campus lamp posts** (`BPUTCampusMap.getLampPostPositions()`).
- **Zero-Duplication Layer Reuse**: Reuses single `overlayGraphics`, `sunbeamGraphics`, and `lampGlowGraphics` instances cleared and redrawn on time change; cleanly unsubscribes and destroys on scene shutdown.
- **HUD Time Display**: `HUDSystem` now displays the current time period (`Morning` / `Afternoon` / `Evening`) in the location subtitle banner and shows Chapter 2 completion status when all active quests finish.

#### 2. Rest at Himalaya Hall Bed & Schedule Refresh (`src/game/world/HimalayaInteriorMap.js`, `src/game/systems/StoryManager.js`)
- Interacting with **Rocky's Bed** (`rocky_bed`) inside Himalaya Hall opens a confirmation prompt (`Rest until Afternoon/Evening/Morning` vs `Not right now`).
- Confirming calls `storyManager.advanceTimePeriod()` (`morning -> afternoon -> evening -> morning`), triggers a brief cozy fade-in transition in `HimalayaInteriorScene`, updates indoor/outdoor atmosphere automatically, persists the new time to `localStorage`, and naturally refreshes Anya's scheduled location across **CUPGS Classroom A** (morning), **BPUT Park** (afternoon), and **BPUT Canteen** (evening) without any visible mid-scene teleportation.

#### 3. Side-Effect-Free Memory Replay (`src/data/memoryReplay.js`, `src/components/JournalModal.jsx`)
- Every unlocked memory card in the Journal's **Memories** tab now includes a **`REPLAY MEMORY`** button.
- **Chapter 1 Memories (1–3)** open in an inline read-only **Memory Replay Reader** inside the Journal with a clear `REPLAY MODE — Progress Unchanged` banner, allowing players to step through pages and pick choices via `buildReadOnlyReplayPages()` & `applyReadOnlyReplayChoice()` with all state-mutation hooks (`onEnter`, `setFlags`, `unlockMemory`, `completeQuest`, `setTimePeriod`, `onSelect`) stripped.
- **Chapter 2 Memory (Memory 4)** opens the NightLine late-night phone UI in `replay: true` mode with a `REPLAY MODE — Progress Unchanged` banner and zero mutations to `StoryManager` or `localStorage`.

#### 4. Chapter 2 — The Midnight Proposal (`src/data/storyChapter2.js`, `src/components/PhoneMessengerModal.jsx`)
- **Seamless Unlock & Save Compatibility**: Automatically unlocks upon completing Chapter 1 (and upgrades existing Milestone 7 completed saves on load via `ensureChapter2Unlocked(storyManager)` without losing any Chapter 1 memories, flags, quests, or Rocky's outfit).
- **Quest (`q_ch2_midnight_proposal`)**: Guides Rocky back to his room in Himalaya Hall (objective 1 auto-completes on entering Rocky's Room) and to check his phone at **Rocky's Study Desk** during **Evening** (if checked during Morning/Afternoon, Rocky is gently reminded to rest at his bed until Evening).
- **Original Late-Night Phone UI (`NightLine`)**: Custom midnight-indigo pixel-art phone overlay (`PhoneMessengerModal.jsx`) — completely original, no WhatsApp branding — displaying `12:00 AM • DEC 11, 2022`, contact header (`Anya • Online`), subtle typing indicator, keyboard (`1`/`2`, `Enter`, `Esc`) and touch/click choice controls.
- **Grounded Real-Memory Sequence (`MIDNIGHT_PROPOSAL_STAGES`)**:
  1. At **12:00 AM on December 11, 2022**, Rocky sends his midnight proposal and chooses how to add that he will delete the message if Anya doesn't reply.
  2. Anya replies pointing out she uses another messaging account where deleted messages remain visible anyway; Rocky reacts to his escape plan failing.
  3. Anya turns down the proposal kindly and honestly because they have only known each other for a few days, even though she likes him; Rocky chooses how he takes her honest answer.
  4. Reflective closing screen (`December 11, 2022 — After Midnight`) confirming they are not a couple yet, recording **Memory 4: The Midnight Proposal (`mem_4_midnight_proposal`)**, completing `q_ch2_midnight_proposal`, and setting `chapter_2_completed = true`.
- **Modal Lock Synchronization**: Added `storyManager.isModalOpen()` covering both Journal and Phone overlays across all 4 gameplay scenes, `InteractionSystem.closeDialogue()`, and `HUDSystem` hotkeys so movement, `[J]`/`[M]`/`[N]` shortcuts, and `MobileControls` stay cleanly paused whenever either modal is open.
- **Post-Chapter-2 Campus Dialogue**: Added a warm, grounded post-Chapter-2 conditional line to `Anya.js` referencing the deleted-message account moment without implying they are a couple yet.

---

### Modified & Created Files (Milestone 8)

| File | Status | Description |
| :--- | :--- | :--- |
| `src/data/storyChapter2.js` | **Created** | Modular Chapter 2 metadata, Memory 4, Quest `q_ch2_midnight_proposal`, 4-stage Midnight Proposal flow, and unlock/completion helpers. |
| `src/data/memoryReplay.js` | **Created** | Unified Memories 1–4 catalog and pure, side-effect-free read-only dialogue replay helpers. |
| `src/components/PhoneMessengerModal.jsx` | **Created** | Original late-night pixel-art phone UI (`NightLine`) supporting interactive staged progression, typing indicator, keyboard/touch controls, and read-only replay mode. |
| `src/game/systems/StoryManager.js` | **Modified** | Added `activePhoneSession`, `isModalOpen()`, `openPhoneSession()`, `closePhoneSession()`, `getNextTimePeriod()`, and `advanceTimePeriod()`. |
| `src/game/systems/AtmosphereSystem.js` | **Modified** | Connected lighting wash, window sunbeams, and evening campus lamp-post glows to `StoryManager.getTimePeriod()` with zero Graphics duplication. |
| `src/game/world/BPUTCampusMap.js` | **Modified** | Added `getLampPostPositions()` returning all 12 BPUT campus lamp-post lantern centers. |
| `src/game/world/HimalayaInteriorMap.js` | **Modified** | Added rest-at-bed confirmation & time advancement (`rocky_bed`) and Chapter 2 evening desk phone trigger (`rocky_desk`). |
| `src/data/storyChapter1.js` | **Modified** | Calls `ensureChapter2Unlocked(s)` when Chapter 1 Memory 3 completes. |
| `src/components/JournalModal.jsx` | **Modified** | Displays Chapter 1 & Chapter 2 memories (`X/4`), adds side-effect-free `REPLAY MEMORY` buttons + inline replay reader, and guards `[J]` while phone modal is open. |
| `src/game/scenes/CollegeScene.js` | **Modified** | Passes lamp positions to `AtmosphereSystem`, upgrades saves via `ensureChapter2Unlocked`, and syncs pause state with `storyManager.isModalOpen()`. |
| `src/game/scenes/HimalayaInteriorScene.js` | **Modified** | Upgrades saves via `ensureChapter2Unlocked`, updates Chapter 2 room arrival objective, adds rest fade-in transition, and syncs pause state with `isModalOpen()`. |
| `src/game/scenes/CupgsInteriorScene.js` | **Modified** | Synced pause/freeze handling with `storyManager.isModalOpen()` for Journal and Phone modals. |
| `src/game/scenes/CanteenInteriorScene.js` | **Modified** | Synced pause/freeze handling with `storyManager.isModalOpen()` for Journal and Phone modals. |
| `src/game/systems/InteractionSystem.js` | **Modified** | Updated `closeDialogue()` to keep player frozen & touch controls hidden when a dialogue choice opens a modal (e.g. Phone UI). |
| `src/game/systems/HUDSystem.js` | **Modified** | Displays live time period in location subtitle, guards `[M]`/`[N]` with `isModalOpen()`, and displays Chapter 2 completion hint. |
| `src/game/entities/Anya.js` | **Modified** | Added warm post-Chapter-2 conditional campus dialogue line. |
| `src/App.jsx` | **Modified** | Mounted `PhoneMessengerModal` and ensured `handleResetWorld` closes any active phone session. |
| `src/styles/index.css` | **Modified** | Added responsive pixel-art styles for `PhoneMessengerModal` (`NightLine`) and Journal Memory Replay UI. |
| `DEVELOPMENT_LOG.md` & `README.md` | **Updated** | Documented Milestone 8 features, file changes, automated test results, known limitations, and Milestone 9 recommendations. |

---

### Dependencies

- **Production**: `phaser@^3.90.0`, `react@^18.3.1`, `react-dom@^18.3.1`
- **Development**: `@vitejs/plugin-react@^4.3.4`, `vite@^6.0.1`

*(Zero new external dependencies added.)*

---

### Test Results & Verification (Milestone 8)

1. **Production Build (`npm run build`)**:
   - **Result**: Passed with **Exit code 0** (`61 modules transformed`, built in `7.49s`, zero syntax or bundling errors).
2. **Automated Milestone 8 Verification Suite (Node.js ESM)**:
   - **Test 1 (Dynamic Atmosphere & Lamp Glow Reuse)**: Verified distinct `morning`, `afternoon`, and `evening` presets (outdoor + indoor), verified all 12 BPUT campus lamp positions, verified evening lamp glows toggle on only during outdoor evening, and confirmed exactly 3 Graphics objects are allocated with zero duplication across repeated time cycles.
   - **Test 2 (Bed Rest & Anya Schedule Refresh)**: Verified `rocky_bed` confirmation choice leaves time unchanged when declined, cycles `morning -> afternoon -> evening -> morning` when confirmed, emits `{ rested: true }`, and cleanly updates Anya's scheduled location (`CupgsInteriorScene` -> `BPUT Park` -> `BPUT Canteen`).
   - **Test 3 (Milestone 7 Save Compatibility & Chapter 2 Completion)**: Seeded a Milestone 7 save (Chapter 1 complete, formal outfit, 3 memories), verified `ensureChapter2Unlocked()` upgrades cleanly to Chapter 2 without losing outfit/memories/flags, verified daytime vs evening desk behavior, verified NightLine phone launch + grounded Dec 11, 2022 content (with zero WhatsApp branding), and verified completion unlocks `mem_4_midnight_proposal` and completes `q_ch2_midnight_proposal`.
   - **Test 4 (Side-Effect-Free Memory Replay)**: Replayed all 3 Chapter 1 memories across choice branches via `memoryReplay.js` and opened/closed Chapter 2 phone replay mode; verified `StoryManager.state` and saved `localStorage` JSON remained byte-for-byte identical with zero duplicate rewards.
   - **Test 5 (End-to-End Chapter 1 -> 2 Auto-Unlock, Save/Load Roundtrip & Corrupted Data Recovery)**: Verified completing Chapter 1 auto-unlocks Chapter 2, verified fresh `StoryManager` reload preserves all 4 memories/quests/outfit/time/flags, and verified corrupted JSON recovers cleanly.
3. **Browser / Mobile Visual Inspection Status**:
   - Vite dev server is running at `http://127.0.0.1:3000/`.
   - Automated Chrome visual inspection remains unavailable on this machine (Chrome remote debugging `DevToolsActivePort` is not enabled). Visual rendering of the `NightLine` phone modal, evening lamp-post glow aesthetics, and mobile touch layout on narrow phone viewports have **not** been visually verified by the browser agent and should be checked directly at `http://localhost:3000`.

---

### Known Limitations
- **Visual / Responsive Browser QA**: Phone modal spacing, evening dusk contrast, and mobile touch ergonomics could not be visually captured via Chrome DevTools automation in this environment and require manual visual verification in a desktop/mobile browser.
- **Additional Chapters**: Chapters 3+ (covering subsequent milestones leading up to Rocky and Anya's official relationship) are not yet authored; the modular `src/data/storyChapter*.js` + `memoryReplay.js` architecture is ready to extend.

---

### Exact Run Commands

```powershell
# Navigate to the project root
cd C:\Users\spyan\.gemini\antigravity\scratch\our-little-world

# Install dependencies (if needed)
npm install

# Start the development server
npm run dev

# Create a production build
npm run build
```

Open **`http://localhost:3000`** in your browser.
- **`WASD` / Arrow Keys** (or on-screen D-pad): Move Rocky
- **`E`** (or on-screen `[E]` button): Talk to Anya, inspect objects, rest at Rocky's bed in Himalaya Hall, switch outfits at Rocky's wardrobe, check Rocky's desk & phone, or enter/exit CUPGS, BPUT Canteen, and Himalaya Hall
- **`J`** (or top-center **`JOURNAL [J]`** button): Open/close the Journal (Quests, Memories & Memory Replay, Save & Reset Progress)
- **`1` / `2` / `Enter` / `Esc`** (or click/tap): Navigate choices inside the late-night `NightLine` phone scene
- **`M`**: Toggle BPUT campus minimap | **`N`**: Toggle SFX | **`T`**: Toggle mobile controls on desktop

---

### Next Recommended Milestone: Milestone 9 — Ambient Campus Life, Soundscapes & Chapter 3
1. **Ambient Campus Soundscapes & Audio Polish**:
   - Extend `AudioSystem.js` with gentle procedural Web Audio ambient cues (subtle morning birdsong / park breeze, evening cricket hum, soft phone message chime) that respect the `[N]` mute toggle.
2. **Ambient Campus NPCs & Environmental Storytelling**:
   - Add background CUPGS classmates/friends (e.g., Rocky's two bench friends and Anya's three friends during Chapter 1 classroom scenes or canteen chatter) without crowding walkways or breaking existing colliders.
3. **Chapter 3 Story Module (`src/data/storyChapter3.js`)**:
   - Author the next real-memory chapter continuing from December 2022 using the established Journal, `StoryManager`, `PhoneMessengerModal`, and `memoryReplay.js` systems.

---

## Milestone 7: In-Game Journal, NPC Schedule System & Chapter 1 — First Encounters (Completed)

### Character Roles & World Integrity (Preserved)
- **Rocky (Main Playable Character)**: Sole playable protagonist (`Player.js`), starting at **CUPGS** with casual/formal wardrobe switching in **Himalaya Hall** and full keyboard + mobile controls.
- **Anya (Non-Playable Character - NPC)**: Autonomous NPC (`Anya.js`) placed dynamically across **CUPGS**, **BPUT Park**, and **BPUT Canteen** via `NPCScheduleSystem`.
- **Historical Campus & Hostel Restrictions**: All BPUT campus landmarks, enterable interiors (CUPGS, BPUT Canteen, Himalaya Hall), permanently sealed Ganga–Himalaya connecting doors, and Ganga Hall entry restrictions are fully preserved.

---

### Implemented Features

#### 1. Pixel-Art In-Game Journal (`src/components/JournalModal.jsx` & `src/styles/index.css`)
- **Access**: Toggleable via the **`[J]`** key, `Escape` to close, or the top-center **`JOURNAL [J]`** button for mouse and mobile touch users.
- **Pause Synchronization**: Opening the Journal sets `storyManager.setJournalOpen(true)`, freezing Rocky and hiding `MobileControls` cleanly across all gameplay scenes (`CollegeScene`, `CupgsInteriorScene`, `CanteenInteriorScene`, `HimalayaInteriorScene`).
- **Sections**:
  - **Header & Status Bar**: Displays current Chapter number, title, description, in-game time period (`Morning` / `Afternoon` / `Evening`), Rocky's current outfit, collected memory counter, and Anya's current gameplay location.
  - **Quests Tab**: Active Quests with objective checklists (`[x]` / `[ ]`) and next-step guidance, plus Completed Quests.
  - **Memories Tab**: Collected Story Memories (`Memory 1: First Sight`, `Memory 2: The BEE Notes Excuse`, `Memory 3: December 6, 2022`) with locked slots (`???`) for undiscovered memories.
  - **Save & Data Tab**: Manual **Save Progress** button with timestamp & feedback toast, and **Reset Progress** button protected by a two-step inline confirmation (`CONFIRM RESET` / `CANCEL`) that cleanly resets `StoryManager` and restarts `CollegeScene` at CUPGS.
- **Responsive Design**: Scrollable modal container with mobile media queries (`<= 640px`), comfortable tap targets, and stepped pixel-art borders matching the in-game RPG palette.

#### 2. Reusable NPC Schedule System (`src/game/systems/NPCScheduleSystem.js`)
- Priority-ordered schedule engine evaluating **active chapter**, **story flags/memories**, and **in-game time period** (`morning`, `afternoon`, `evening`).
- **Anya's Gameplay Placements** *(gameplay placements only — not claimed as historical routines)*:
  - **CUPGS — Classroom A** (`CupgsInteriorScene`, `col 5.5, row 5.2`) during Memory 1 and post-Chapter-1 mornings.
  - **BPUT Park** (`CollegeScene`, `col 51.2, row 14.0`) during Memory 2 and post-Chapter-1 afternoons.
  - **BPUT Canteen** (`CanteenInteriorScene`, `col 7.2, row 7.8`) during Memory 3 and post-Chapter-1 evenings.
- **No Visible Teleportation**: Evaluated cleanly on scene entry/spawn via `getPlacementForScene(npcId, sceneKey, story)` so Anya never pops out of existence in front of Rocky mid-scene and never duplicates across scenes.

#### 3. Chapter 1 — First Encounters (`src/data/storyChapter1.js`)
Built modularly around the three real memories without fabricating quotations, extra dates, or including the induction event:
- **Memory 1: First Sight (`mem_1_first_sight`)** — *CUPGS Classroom A*:
  - Quest `q_ch1_first_sight` guides Rocky inside CUPGS into Classroom A.
  - Reflects both Rocky and Anya being upgraded from ECE to CSE, Anya sitting with three friends on the front bench and Rocky sitting behind with two friends, and Rocky thinking she looks cool.
  - Interactive reflection choice -> unlocks Memory 1, completes Quest 1, starts Quest 2, advances time to `afternoon`.
- **Memory 2: The BEE Notes Excuse (`mem_2_bee_notes`)** — *BPUT Park*:
  - Quest `q_ch1_bee_notes` guides Rocky along the main BPUT campus road to BPUT Park (updating objective 1 automatically on arrival).
  - Interactive choice for asking Anya for Basic Electrical Engineering (BEE) notes as an excuse to get her number -> unlocks Memory 2, completes Quest 2, starts Quest 3, advances time to `evening`.
- **Memory 3: December 6, 2022 (`mem_3_dec6_stickers`)** — *BPUT Canteen or Rocky's Study Desk in Himalaya Hall*:
  - Quest `q_ch1_dec6_stickers` triggers when Rocky visits Anya in BPUT Canteen (or checks his study desk in Himalaya Hall).
  - Anya sends the BEE notes PDF -> Rocky chooses how to reply with a Gojo sticker -> Anya replies with another anime sticker -> Rocky chooses how to pretend he did not already know she watched anime despite having seen her watch it in class -> Anya confirms she watches anime.
  - Unlocks Memory 3 (`December 6, 2022`), completes Quest 3, and marks `chapter_1_completed = true`.

#### 4. StoryManager & HUD Enhancements
- Extended `StoryManager.js` (schema v2, backwards-compatible with v1 saves) with `chapter.description`, `timePeriod`, `memories` collection (`unlockMemory`, `hasMemory`, `getMemories`), quest `objectives` arrays, and `isJournalOpen` pause state.
- Upgraded `HUDSystem.js` with a compact live **Active Quest Goal pill** beneath the top-left location badge and added `[J] Journal` to the top-right controls bar.

---

### Modified & Created Files

| File | Status | Description |
| :--- | :--- | :--- |
| `src/data/storyChapter1.js` | **Created** | Modular Chapter 1 data: 3 real memories, 3 quests with objectives, and choice-based dialogues. |
| `src/game/systems/NPCScheduleSystem.js` | **Created** | Reusable chapter/flag/time NPC placement system across CUPGS, BPUT Park, and BPUT Canteen. |
| `src/components/JournalModal.jsx` | **Created** | Responsive pixel-art Journal modal (`[J]` key & button) with Quests, Memories, Save, and confirmed Reset. |
| `src/game/systems/StoryManager.js` | **Modified** | Added chapter descriptions, in-game time periods, memories collection, quest objectives, and journal pause state. |
| `src/game/entities/Anya.js` | **Modified** | Wired Chapter 1 Memory 1, 2, 3 dialogue flows and post-Chapter-1 conditional dialogue. |
| `src/game/scenes/CollegeScene.js` | **Modified** | Initializes Chapter 1, spawns Anya via `NPCScheduleSystem`, tracks BPUT Park arrival, pauses on Journal open. |
| `src/game/scenes/CupgsInteriorScene.js` | **Modified** | Spawns Anya in Classroom A via `NPCScheduleSystem`, updates Quest 1 entry objective, pauses on Journal open. |
| `src/game/scenes/CanteenInteriorScene.js` | **Modified** | Spawns Anya in BPUT Canteen via `NPCScheduleSystem`, pauses on Journal open. |
| `src/game/scenes/HimalayaInteriorScene.js` | **Modified** | Pauses movement & touch controls while Journal is open. |
| `src/game/world/HimalayaInteriorMap.js` | **Modified** | Allows Rocky's Study Desk to also trigger Memory 3 (Dec 6, 2022) when Memory 2 is complete. |
| `src/game/systems/HUDSystem.js` | **Modified** | Added live Active Quest Goal pill and `[J] Journal` hotkey hint. |
| `src/App.jsx` | **Modified** | Mounted `JournalModal` alongside `GameCanvas` with clean Phaser scene reset handler. |
| `src/styles/index.css` | **Modified** | Added responsive pixel-art styles for the Journal button and modal overlay. |
| `DEVELOPMENT_LOG.md` | **Updated** | Logged Milestone 7 implementation, verification results, limitations, and Milestone 8 roadmap. |

---

### Dependencies

- **Production**: `phaser@^3.90.0`, `react@^18.3.1`, `react-dom@^18.3.1`
- **Development**: `@vitejs/plugin-react@^4.3.4`, `vite@^6.0.1`

*(Zero new external dependencies added.)*

---

### Test Results & Verification

1. **Production Build (`npm run build`)**:
   - **Result**: Passed with **Exit code 0** (`58 modules transformed`, built in `7.14s`, zero syntax or import errors).
2. **Automated Milestone 7 Verification Suite (Node.js)**:
   - Verified zero mention of the induction event in `storyChapter1.js`.
   - Verified full Chapter 1 progression across all 3 memories (`mem_1_first_sight` -> `mem_2_bee_notes` -> `mem_3_dec6_stickers`), all 3 quests, dialogue choices, flags, and time progression (`morning` -> `afternoon` -> `evening`).
   - Verified `NPCScheduleSystem` spawns Anya exclusively in her scheduled scene at each stage (CUPGS Classroom A -> BPUT Park -> BPUT Canteen) with zero duplicates, and verified all 3 spawn coordinates are 100% unobstructed by map/interior colliders.
   - Verified post-Chapter-1 time-based placement across all 3 campus locations.
   - Verified `localStorage` save/load roundtrip preserves all 3 memories, 3 completed quests, flags, and time period; verified Journal lock notification and clean confirmed reset back to Chapter 1 Stage 1.
3. **Browser Visual Inspection Status**:
   - Vite dev server is running cleanly at `http://127.0.0.1:3000/`.
   - Automated Chrome visual inspection remains unavailable on this machine (Chrome remote debugging `DevToolsActivePort` not enabled). Responsive rendering of the Journal modal on narrow phone viewports and live touch interaction have therefore **not** been visually verified by the browser agent and should be checked directly at `http://localhost:3000`.

---

### Known Limitations
- **Time-of-Day Visual Tinting**: In-game `timePeriod` (`morning` / `afternoon` / `evening`) currently drives NPC schedules and Journal display while `AtmosphereSystem` retains the warm afternoon lighting wash; distinct morning/afternoon/evening sky tints can be added in Milestone 8.
- **Additional Chapters**: Chapter 2+ content is not yet authored; the modular `src/data/storyChapter*.js` pattern and `StoryManager` are ready for future chapters.

---

### Exact Run Commands

```powershell
# Navigate to the project root
cd C:\Users\spyan\.gemini\antigravity\scratch\our-little-world

# Install dependencies (if needed)
npm install

# Start the development server
npm run dev

# Create a production build
npm run build
```

Open **`http://localhost:3000`** in your browser.
- **`WASD` / Arrow Keys** (or on-screen D-pad): Move Rocky
- **`E`** (or on-screen `[E]` button): Talk to Anya, inspect objects, switch outfits at Rocky's wardrobe, or enter/exit CUPGS, BPUT Canteen, and Himalaya Hall
- **`J`** (or top-center **`JOURNAL [J]`** button): Open/close the Journal (Quests, Memories, Save & Reset Progress)
- **`M`**: Toggle BPUT campus minimap | **`N`**: Toggle SFX | **`T`**: Toggle mobile controls on desktop

---

## Milestone 8 — Dynamic Atmosphere, Memory Replay & Chapter 2: The Midnight Proposal

**Date**: 2026-11-18  
**Status**: Completed & Verified

### Overview & Objectives
Milestone 8 introduced dynamic time-of-day campus lighting synced with story progression, in-game resting at Rocky's hostel bed to advance the clock, a side-effect-free in-game memory replay viewer inside the Journal, and Chapter 2: The Midnight Proposal with an original retro mobile chat interface (**NightLine**).

---

### Features Implemented

#### 1. Dynamic Time-of-Day Atmosphere
- Connected `AtmosphereSystem.js` to `StoryManager.getTimePeriod()`:
  - **Morning**: Crisp, warm daylight tint (`#ffffff` / low amber tint).
  - **Afternoon**: Golden sunlight wash (`#ffeed6`).
  - **Evening**: Warm amber dusk (`#d68a52`), darker surroundings, and softly glowing campus lamp posts with procedural radial light flares.
- Transitions update smoothly whenever `StoryManager` emits time period changes.

#### 2. In-Game Time Progression (Rest at Bed)
- Rocky can interact with his hostel bed in **Himalaya Hall** to rest and advance the time period:
  - `Morning` → `Afternoon` → `Evening` → `Morning`.
  - Automatically updates `NPCScheduleSystem` Anya placement across CUPGS, BPUT Park, and BPUT Canteen.

#### 3. Side-Effect-Free Memory Replay
- Created `src/data/memoryReplay.js`:
  - Standalone, immutable dialogue and scene player.
  - Allows players to review unlocked memories inside the Journal without resetting flags, overwriting quest progression, or awarding duplicate rewards.
  - Supports both standard visual novel dialogue cards and full **NightLine** chat replay.

#### 4. Chapter 2 — The Midnight Proposal (December 11, 2022 • 12:00 AM)
- Created `src/data/storyChapter2.js`:
  - Quest `q_ch2_midnight_proposal`: Rocky is in his room in Himalaya Hall at evening.
  - Checking his phone/study desk triggers the midnight message sequence at **12:00 AM, December 11, 2022**.
  - Created `src/components/PhoneMessengerModal.jsx`: Retro pixel-art mobile messaging UI ("NightLine") with custom chat bubbles, timestamps, and branching player replies.
  - Completing the late-night exchange unlocks **Memory 4: The Midnight Proposal (`mem_4_midnight_proposal`)**, completes the quest, and marks `chapter_2_completed = true`.

---

### Modified & Created Files

| File | Status | Description |
| :--- | :--- | :--- |
| `src/data/storyChapter2.js` | **Created** | Chapter 2 story data: Midnight proposal quest, objectives, and NightLine dialogue flow. |
| `src/data/memoryReplay.js` | **Created** | Side-effect-free replay registry for all unlocked memories. |
| `src/components/PhoneMessengerModal.jsx` | **Created** | Pixel-art NightLine mobile messaging modal for interactive phone dialogues. |
| `src/game/systems/AtmosphereSystem.js` | **Modified** | Wired dynamic morning/afternoon/evening sky tinting and evening lamp glows to StoryManager. |
| `src/game/world/HimalayaInteriorMap.js` | **Modified** | Added bed resting interaction to cycle time-of-day periods. |
| `src/components/JournalModal.jsx` | **Modified** | Integrated Memory Replay viewer tab for unlocked story memories. |
| `src/App.jsx` | **Modified** | Mounted `PhoneMessengerModal` alongside GameCanvas and JournalModal. |

---

## Milestone 9 — Ambient Campus Life, Soundscapes & Chapter 3: June 5, 2023

**Date**: 2026-11-18  
**Status**: Completed & Verified

### Overview & Objectives
Milestone 9 brought campus spaces to life with background student NPCs, procedural Web Audio soundscapes, and Chapter 3: June 5, 2023 (marking the official start of Rocky and Anya's relationship).

---

### Features Implemented

#### 1. Ambient Campus Life
- Created `src/game/systems/AmbientNPCSpawner.js`:
  - Places 4–5 ambient student NPCs across key campus spaces: CUPGS corridor and forecourt, BPUT Park stone walkways, and BPUT Canteen.
  - Recreates the historical classroom seating arrangement in CUPGS Classroom A: Anya sitting with three friends on the front bench, Rocky sitting behind with two friends.
  - Ambient NPCs have small collision footprints, non-intrusive idle animations, and never block Rocky's pathways or interfere with Anya's scheduled placement.

#### 2. Procedural Soundscapes & Audio Polish
- Extended `src/game/systems/AudioSystem.js` with pure Web Audio synthesis:
  - **Morning**: Gentle birdsong blips and airy morning breeze.
  - **Afternoon**: Warm golden daylight campus ambiance.
  - **Evening**: Soft cricket chirps and mellow dusk resonance.
  - **Phone Chimes**: Soft retro notification beeps when messages arrive in NightLine.
  - Synced with the `[N]` global SFX/ambient mute toggle.

#### 3. Chapter 3 — June 5, 2023 (`relationship_official`)
- Created `src/data/storyChapter3.js`:
  - Quest `q_ch3_june5_proposal`: Campus catch-up lead-in after exams.
  - Rocky rests at Himalaya Hall or receives an evening message from Anya via NightLine.
  - Anya initiates the relationship proposal. Rocky accepts with heartfelt dialog options.
  - Unlocks **Memory 5: June 5, 2023 (`mem_5_june5_relationship`)**, completes the quest, marks `chapter_3_completed = true`, sets `relationship_official = true`, and sets `relationship_start_date = '2023-06-05'`.

---

### Modified & Created Files

| File | Status | Description |
| :--- | :--- | :--- |
| `src/data/storyChapter3.js` | **Created** | Chapter 3 data: June 5, 2023 proposal story flow and relationship officialization. |
| `src/game/systems/AmbientNPCSpawner.js` | **Created** | Non-blocking ambient student spawner for CUPGS, BPUT Park, and Canteen. |
| `src/game/systems/AudioSystem.js` | **Modified** | Added procedural morning/afternoon/evening ambient synthesizers and phone chimes. |
| `src/game/scenes/CollegeScene.js` | **Modified** | Integrated ambient NPC spawner and time-based audio transitions. |
| `src/game/scenes/CupgsInteriorScene.js` | **Modified** | Recreated Classroom A bench seating arrangement with student groups. |

---

## Milestone 10 — Campus Walk-Together, Hanuman Vatika First Date & Relationship Scrapbook

**Date**: 2026-11-18  
**Status**: Completed & Verified

### Overview & Objectives
Milestone 10 introduced the Campus Walk-Together companion mode unlocked after June 5, 2023, the explorable Hanuman Vatika first date scene in the context of Hanuman Puja, and the in-game Relationship Scrapbook with local photo attachments and timeline view.

---

### Features Implemented

#### 1. Campus Walk-Together Mode (`[F]`)
- Created `src/game/systems/FollowPathAI.js`:
  - Unlocks strictly after `relationship_official === true` (post-Chapter 3).
  - Rocky can invite Anya to walk together via `[F]` key, talking to her directly, or clicking the Walk Together pill in the Journal.
  - Obstacle-aware follow-path AI: Anya follows at a natural distance (~38px), matches Rocky's speed (144px/s), respects building colliders, and never walks through walls.
  - **Historical Hostel Boundary Enforcement**: Anya strictly stops and waits at the hostel road boundary outside Himalaya Hall (`BPUT_RESTRICTED_FOLLOW_ZONES`). She never enters boys' hostel grounds or the sealed connecting bridge.

#### 2. Chapter 4 — First Date at Hanuman Vatika
- Created `src/data/storyChapter4.js`, `src/game/scenes/HanumanVatikaScene.js`, and `src/game/world/HanumanVatikaMap.js`:
  - Peaceful, respectful temple garden environment: sandstone pathways, shrine courtyard, Hanuman Puja pavilion, marigold flowerbeds, lotus pond, and quiet garden bench.
  - Quest `q_ch4_hanuman_vatika`: Rocky and Anya visit Hanuman Vatika together for their first date in the context of Hanuman Puja.
  - Unlocks **Memory 6: First Date at Hanuman Vatika (`mem_6_hanuman_vatika`)**, clearly documented as ***Date not specified*** to preserve historical truth.

#### 3. Relationship Scrapbook & Timeline
- Created `src/game/systems/ScrapbookStorage.js` and updated `src/components/JournalModal.jsx`:
  - Chronological Relationship Timeline clearly separating confirmed dates (*December 6, 2022*, *December 11, 2022*, *June 5, 2023*) from undated memories.
  - Players can attach their own couple photos locally to memory slots (downscaled client-side to `640px` max edge).
  - Stored purely client-side in browser `localStorage` (`our_little_world_scrapbook_v1`) with zero external uploads.

---

### Modified & Created Files

| File | Status | Description |
| :--- | :--- | :--- |
| `src/data/storyChapter4.js` | **Created** | Chapter 4 story data: Hanuman Vatika first date quest and memories. |
| `src/game/scenes/HanumanVatikaScene.js` | **Created** | Walkable temple garden scene with puja pavilion, lotus pond, and bench. |
| `src/game/world/HanumanVatikaMap.js` | **Created** | Multi-layered map and colliders for Hanuman Vatika. |
| `src/game/systems/FollowPathAI.js` | **Created** | Obstacle-aware companion follow AI with hostel boundary restriction. |
| `src/game/systems/ScrapbookStorage.js` | **Created** | Local photo storage helper with client-side image compression. |
| `src/components/JournalModal.jsx` | **Modified** | Added Scrapbook Timeline tab with photo attachment and date badges. |

---

## Milestone 11 — Release Polish, Performance & Backup System

**Date**: 2026-11-18  
**Status**: Completed & Verified

### Overview & Objectives
Milestone 11 focused on production bundle optimization, vendor chunk splitting, a pixel-art loading indicator in `PreloadScene`, and complete JSON save & scrapbook backup export/import in the Journal.

---

### Features Implemented

#### 1. Production Bundle Optimization & Loading Screen
- Configured Vite `build.rollupOptions.output.manualChunks` in `vite.config.js`:
  - `vendor-phaser` (~1.48 MB) cleanly separated from `vendor-react` / `vendor-react-dom` (~142 kB) and application logic (`index.js` ~247 kB).
- Added real asset loading indicator in `src/game/scenes/PreloadScene.js`:
  - 8 real procedural texture generation steps rendered with a pixel-art themed progress bar and stage status label.

#### 2. Save & Scrapbook Backup / Restore System
- Created `src/game/systems/BackupManager.js`:
  - **EXPORT BACKUP**: Exports full story state, completed quests, unlocked memories, flags, and attached scrapbook photos as a downloadable JSON file (`our-little-world-backup-YYYY-MM-DD.json`).
  - **IMPORT BACKUP**: Safe 3-step restore workflow:
    1. Validates backup file structure and schema version. Rejects corrupted or invalid files without modifying current save.
    2. Shows a detailed **Backup Preview** (Chapter, active quests, memory count, attached photos count).
    3. User clicks **CONFIRM RESTORE** to apply (or **CANCEL** to leave current save untouched).
  - Integrated into Journal → **SAVE & DATA**.

---

### Modified & Created Files

| File | Status | Description |
| :--- | :--- | :--- |
| `src/game/systems/BackupManager.js` | **Created** | Robust JSON backup validator, exporter, and importer. |
| `vite.config.js` | **Modified** | Configured vendor chunk splitting for Phaser, React, and React DOM. |
| `src/game/scenes/PreloadScene.js` | **Modified** | Added real pixel-art loading progress indicator and smooth scene transition. |
| `src/components/JournalModal.jsx` | **Modified** | Added EXPORT BACKUP, IMPORT BACKUP, and Backup Preview UI under SAVE & DATA. |

---

## Milestone 12 — Deployment, PWA & Release-Ready Packaging

**Date**: 2026-11-18  
**Status**: Completed & Verified

### Overview & Objectives
Milestone 12 prepared Our Little World for instant multi-platform hosting (Netlify Drop, Vercel, GitHub Pages) and packaged the game as a Progressive Web App (PWA) installable on phones and laptops with offline capabilities.

---

### Features Implemented

#### 1. Multi-Platform Deployment Readiness
- Relative base path (`./`) configured in `vite.config.js` with optional `VITE_BASE_PATH` override support for root domains or subpaths.
- Added pre-configured deployment templates:
  - `netlify.toml`: Build command, publish directory, service worker no-cache headers, SPA redirects.
  - `vercel.json`: Framework preset, routing rewrites, cache control headers.
  - `.github/workflows/deploy-pages.yml`: Automated GitHub Pages deployment workflow.
- Verified zero credentials, API keys, or personal tokens in repo. Git repository remains local and unpushed.

#### 2. Progressive Web App (PWA)
- Created `public/manifest.webmanifest`:
  - Standalone display mode, landscape orientation lock, background color `#14121e`, theme color `#e59866`.
- Generated 4 original pixel-art application PNG icons:
  - `public/icons/icon-192.png` (192x192)
  - `public/icons/icon-512.png` (512x512)
  - `public/icons/icon-maskable-512.png` (512x512)
  - `public/icons/apple-touch-icon.png` (180x180)
- Created `public/sw.js` (Service Worker `v12`):
  - **Network-First** for HTML navigations to prevent stale app shell traps.
  - **Cache-First** for hashed asset chunks in `/assets/`.
  - **Stale-While-Revalidate** for icons and manifest.
  - **Strict Security**: Excludes non-GET requests, external origins, private `.json` backups, and user photo data.
- Created `src/game/systems/pwaManager.js`:
  - Non-intrusive in-game update banner with one-click refresh activation.

---

### Modified & Created Files

| File | Status | Description |
| :--- | :--- | :--- |
| `public/manifest.webmanifest` | **Created** | PWA manifest with standalone mode, icons, and theme colors. |
| `public/sw.js` | **Created** | Production service worker with safe caching policies. |
| `public/icons/*` | **Created** | 4 original pixel-art PNG app icons (192, 512, maskable, apple-touch). |
| `src/game/systems/pwaManager.js` | **Created** | Production service worker registration and update notification banner. |
| `netlify.toml` | **Created** | Netlify deployment configuration with header caching rules. |
| `vercel.json` | **Created** | Vercel static hosting configuration. |
| `.github/workflows/deploy-pages.yml` | **Created** | GitHub Pages deployment workflow. |

---

## Milestone 13 — Final Game QA, Deployment Handoff & Release Candidate

**Date**: 2026-11-19  
**Status**: Completed & Verified

### Overview & Objectives
Milestone 13 delivered comprehensive automated browser quality assurance using Playwright against the production preview server, resolved real bugs discovered during testing, authored the step-by-step Netlify Drop deployment checklist in `README.md`, verified strict privacy protections, and established the architectural framework for Chapter 5 (long-distance relationship after graduation in May 2026) without fabricating any story content.

---

### Features & QA Implemented

#### 1. Automated Browser QA Suite (Playwright)
- Added `@playwright/test` devDependency in `package.json`.
- Created `playwright.config.js` targeting Google Chrome (`channel: 'chrome'`) against the production preview server (`npm run preview` on `http://127.0.0.1:4173`).
- Created `tests/e2e/game.spec.js` covering 4 comprehensive end-to-end test specifications across both desktop and mobile viewports:
  1. **PWA Endpoints, Manifest, Icons & Privacy**:
     - Verified `manifest.webmanifest`, `sw.js`, `favicon.ico`, and all 4 icons return `200 OK`.
     - Verified manifest metadata (`name: 'Our Little World'`, `display: 'standalone'`, `orientation: 'landscape'`).
     - Verified **zero console errors**, zero uncaught page exceptions, and **zero external network requests** (all requests stay on `127.0.0.1:4173`).
  2. **Initial Loading, Main Menu, Movement, Doorway Transition & Journal**:
     - Started fresh journey from `MainMenuScene` via keyboard `Enter`.
     - Verified Chapter 1 initialization and active starting quest.
     - Moved Rocky to the CUPGS entrance doorway and pressed `[E]` to trigger transition.
     - Verified arrival updated Quest 1 objective 0 (`done: true`).
     - Opened Journal via `[J]` button; verified zero horizontal overflow.
     - Tested Save Progress toast notification.
     - Tested Reset Progress confirmation dialog and verified `CANCEL` leaves save intact.
     - Reloaded page and verified `CONTINUE` resumes saved progress cleanly without overwrite.
  3. **All 6 Memories Replay, Scrapbook Timeline & Backup Export/Restore**:
     - Seeded completed Chapter 4 save with attached Scrapbook photo.
     - Continued saved game and verified 6/6 Memories counter.
     - Verified `Walk Together` status pill toggles `ON` and back `OFF`.
     - Replayed Memory 1 inline visual dialogue; replayed Memory 4 in NightLine phone modal.
     - Verified Scrapbook Timeline distinguishes confirmed dates (*December 6, 2022*, *December 11, 2022*, *June 5, 2023*) from undated memories.
     - Exported backup JSON to real disk file; verified filename format (`our-little-world-backup-YYYY-MM-DD.json`).
     - Uploaded corrupted JSON; verified rejection alert and confirmed save was unharmed.
     - Reset progress to Chapter 1, then imported exported backup.
     - Inspected Backup Preview dialog, tested `CANCEL`, then clicked `CONFIRM RESTORE`.
     - Verified restored state restored all 6 memories and preserved attached couple photo.
     - Verified backup export/import makes zero external network requests.
  4. **Narrow Mobile Viewport (390x844 Portrait) Layout Verification**:
     - Tested narrow smartphone screen dimensions.
     - Verified Journal panel and tabs fit with zero horizontal overflow (`scrollWidth - clientWidth <= 2`).
     - Opened NightLine phone modal replay (Memory 5: June 5, 2023) and verified zero horizontal overflow on mobile device frame.

#### 2. Bugs Discovered & Resolved During QA
1. **Service Worker Premature Reload on Initial Install**:
   - *Issue*: In `pwaManager.js`, `navigator.serviceWorker.addEventListener('controllerchange', ...)` was unconditionally triggering `window.location.reload()` whenever the service worker activated and claimed clients on first visit.
   - *Fix*: Added `const hadController = Boolean(navigator.serviceWorker.controller);` guard so page reload only occurs during actual updates (SKIP_WAITING) when a previous controller existed.
2. **Playwright Strict Mode Ambiguity on Memory Location Heading**:
   - *Issue*: In Test 3, `page.getByText('Hanuman Vatika')` matched 4 distinct elements (heading, chapter description, quest title, and completed card).
   - *Fix*: Scoped assertion to `page.getByRole('heading', { name: 'Hanuman Vatika' })`.
3. **Phaser JustDown Keyboard Polling Timing**:
   - *Issue*: Playwright's instantaneous `keyboard.press('KeyE')` with zero delay fired keydown and keyup in the same event loop task before Phaser's `update()` loop ran, causing `Phaser.Input.Keyboard.JustDown()` to return false.
   - *Fix*: Configured a 100–120ms press delay (`{ delay: 100 }`) across test actions so keydown persists across animation frames.

#### 3. Chapter 5 Architectural Preparation (Technical Framework)
- **Context**: Navigating a long-distance relationship between Kerala and Odisha following graduation in May 2026.
- **Strict Authenticity Principle**: ZERO fabricated dialogue, dates, incidents, or memories were authored. The system provides the technical framework ready for real story details when provided:
  - **Story Schema**: `CHAPTER_5_META` structure (`id: 'chapter_5'`, `number: 5`, `title: 'Long Distance'`).
  - **Quest Convention**: Prefixed identifiers (`q_ch5_*`).
  - **NightLine Event Hook**: `ch5_long_distance` messaging session triggerable from study desk/phone.
  - **Timeline Slot**: Reserved slot in Relationship Timeline distinguishing post-graduation timeline.
  - **Replay Compatibility**: Fully supported by `memoryReplay.js` without architecture changes.
  - **Real Details Needed When Ready**:
    1. Real dates or date ranges (departures, train/flight visits, anniversaries).
    2. Real conversation snippets, call themes, or chat logs for the NightLine messenger.
    3. Physical locations if meetups occurred, or home study desk contexts.
    4. Real couple photos and captions for new Scrapbook slots.

#### 4. Manual QA Handoff & Netlify Drop Live Publishing
- Enhanced `README.md` with a complete **Manual QA Checklist** covering:
  - Laptop gameplay across all 5 explorable locations, hostel boundaries, wardrobe outfit swaps, bed time-of-day clock, NightLine phone proposals, Walk-Together companion mode, and Journal backup export/restore.
  - Phone gameplay covering touch D-pad, `[E]` button, PWA standalone installation on Android (Chrome) and iOS (Safari), and offline Airplane mode play.
- Documented step-by-step **Netlify Drop Release Checklist** for deploying `dist/` to an instant HTTPS URL in under 2 minutes without needing Git or exposing code.

---

### Modified & Created Files

| File | Status | Description |
| :--- | :--- | :--- |
| `tests/e2e/game.spec.js` | **Created** | Comprehensive 4-test E2E browser QA suite covering PWA, gameplay, backup, and mobile layout. |
| `playwright.config.js` | **Created** | Playwright configuration targeting Chrome with desktop & mobile projects and preview webServer. |
| `package.json` | **Modified** | Added `@playwright/test` devDependency and `"test:e2e"` script. |
| `.gitignore` | **Modified** | Added `test-results/` and `playwright-report/`. |
| `src/game/systems/pwaManager.js` | **Modified** | Fixed service worker controllerchange reload race condition by checking `hadController`. |
| `README.md` | **Modified** | Added beginner-friendly Netlify Drop release checklist and physical device verification steps. |
| `DEVELOPMENT_LOG.md` | **Updated** | Documented Milestones 8–13, test results, bug fixes, and Chapter 5 technical readiness. |

---

### Dependencies

- **Production**: `phaser@^3.90.0`, `react@^18.3.1`, `react-dom@^18.3.1`
- **Development**: `@playwright/test@^1.65.1`, `@vitejs/plugin-react@^4.3.4`, `vite@^6.0.1`

---

### Test Results & Verification

1. **Production Build (`npm run build`)**:
   - **Result**: Passed with **Exit code 0** (`71 modules transformed`, built in `9.91s`).
   - Output bundle chunks:
     - `dist/index.html` (1.53 kB)
     - `dist/assets/index-*.css` (16.89 kB)
     - `dist/assets/vendor-react-*.js` (12.09 kB)
     - `dist/assets/vendor-react-dom-*.js` (130.43 kB)
     - `dist/assets/index-*.js` (247.01 kB)
     - `dist/assets/vendor-phaser-*.js` (1,481.73 kB)
2. **Automated Playwright Browser QA Suite (`npm run test:e2e`)**:
   - **Result**: **8 passed in 51.6s** (Exit code 0). Verified across both PowerShell and Git Bash (MINGW64):
     ```bash
     spyan@turanya MINGW64 ~/.gemini/antigravity/scratch/our-little-world
     $ npm run test:e2e

     > our-little-world@0.1.0 test:e2e
     > playwright test

     Running 8 tests using 1 worker

       ✓  1 [desktop-chrome] › 1. PWA resources, manifest, icons, service worker & zero console errors (3.2s)
       ✓  2 [desktop-chrome] › 2. Initial loading, Main Menu -> New Journey, Rocky movement, CUPGS transition & Journal (8.9s)
       ✓  3 [desktop-chrome] › 3. All 6 Memories Replay (Dialogue + NightLine Phone), Scrapbook Timeline & Backup Export/Import (7.0s)
       ✓  4 [desktop-chrome] › 4. Narrow Portrait Mobile (390x844) Journal 2x2 Tabs & Phone Modal Layout (3.5s)
       ✓  5 [mobile-landscape] › 1. PWA resources, manifest, icons, service worker & zero console errors (2.8s)
       ✓  6 [mobile-landscape] › 2. Initial loading, Main Menu -> New Journey, Rocky movement, CUPGS transition & Journal (8.7s)
       ✓  7 [mobile-landscape] › 3. All 6 Memories Replay (Dialogue + NightLine Phone), Scrapbook Timeline & Backup Export/Import (7.2s)
       ✓  8 [mobile-landscape] › 4. Narrow Portrait Mobile (390x844) Journal 2x2 Tabs & Phone Modal Layout (3.7s)

       8 passed (51.6s)
     ```
   - Projects: `desktop-chrome` (1280x720) and `mobile-landscape` (844x390).
   - Test breakdown:
     - `1. PWA resources, manifest, icons & zero console errors` — **PASSED** (all assets 200 OK, zero console errors, zero external requests).
     - `2. Initial loading, Main Menu -> New Journey, Rocky movement, CUPGS & Journal` — **PASSED** (New journey start, movement, doorway transition to CupgsInteriorScene, Quest 1 arrival update, Journal modal open/close, Save toast, Reset cancel, reload & safe continue).
     - `3. All 6 Memories Replay, Scrapbook Timeline & Backup Export/Import` — **PASSED** (6/6 memories replay via visual dialogue & NightLine phone modal, confirmed vs. undated timeline, walk-together toggle, real disk backup export, corrupted backup rejection, safe restore with scrapbook photo intact).
     - `4. Narrow Portrait Mobile (390x844) Journal & Phone Layout` — **PASSED** (zero horizontal overflow on Journal 2x2 tab layout and NightLine mobile frame).
   - Verified zero external/unauthorized network requests during gameplay, scrapbook usage, and backup restore.
3. **Physical Device QA Disclosure**:
   - Automated testing in headless Google Chrome has passed with 100% success.
   - Physical handheld device testing (holding an actual Android or iOS smartphone) has **not** occurred in the build environment and should be verified using the Netlify Drop deployment checklist.

---

### Known Limitations
- **Chapter 5 Story Authoring**: Chapter 5 content is intentionally left unauthored until real conversations, memories, and dates are provided.
- **Physical Device Sound Unlocking**: Browsers require a user gesture (tap/click) before playing audio; this is standard browser policy and is handled gracefully.

---

### Exact Run Commands

```powershell
# Navigate to the project root
cd C:\Users\spyan\.gemini\antigravity\scratch\our-little-world

# Install dependencies (if needed)
npm install

# Start development server (http://localhost:3000)
npm run dev

# Build production bundle (output in dist/)
npm run build

# Preview production build locally (http://localhost:4173)
npm run preview

# Run automated Playwright E2E browser test suite
npm run test:e2e
```

---

### Release Status: Release Candidate Ready for Deployment
The project is packaged as a complete, release-ready Progressive Web App in `dist/`. You can immediately deploy it via **Netlify Drop** (drag-and-drop `dist/` to [app.netlify.com/drop](https://app.netlify.com/drop)) to obtain a shareable HTTPS link for both phone and laptop.

---

## Milestone 14 — Live Deployment, Real-Device QA & Release

**Date**: 2026-11-20  
**Status**: Release Verified & Deployment-Ready (Awaiting User Netlify Drop Drag-and-Drop)

### Overview & Objectives
Milestone 14 marks the final pre-publishing and handoff milestone of **Our Little World**. It delivers a clean release audit across production builds and Playwright browser tests, verifies the `dist/` distribution bundle for live deployment via Netlify Drop without Git or exposed secrets, establishes a clear Real-Device QA protocol separating automated test results from manual physical-device checks, and preserves the unauthored Chapter 5 architectural framework.

---

### Features & Verification

#### 1. Final Release Verification (Build & Automated E2E)
- **Production Build (`npm run build`)**:
  - Re-verified clean compilation: **Exit code 0** (`71 modules transformed`, built in `7.35s`).
  - Strict vendor chunk separation confirmed:
    - `dist/assets/vendor-phaser-*.js` (~1.48 MB)
    - `dist/assets/vendor-react-dom-*.js` (~130 kB)
    - `dist/assets/vendor-react-*.js` (~12 kB)
    - `dist/assets/index-*.js` (~247 kB)
    - `dist/assets/index-*.css` (~16.89 kB)
- **Automated Browser E2E Suite (`npm run test:e2e`)**:
  - Executed across `desktop-chrome` (1280×720) and `mobile-landscape` (844×390).
  - **Result**: **8/8 tests passed in 44.1 seconds** (Exit code 0):
    1. PWA resources, manifest, icons, service worker v12, zero console errors, zero external network requests.
    2. Main Menu, New Journey, Rocky movement, CUPGS doorway transition, Quest 1 arrival objective update, Journal open/close, Save toast, Reset cancel, safe reload with Continue.
    3. All 6 memories replay (inline visual novel & NightLine phone modal), confirmed vs. undated timeline separation, Walk-Together toggle, JSON backup export, corrupted backup rejection, safe restore with scrapbook photo intact.
    4. Narrow portrait mobile screen (390×844) zero horizontal overflow on Journal 2x2 tabs and NightLine phone modal.
- **Local Preview Server (`npm run preview`)**:
  - Successfully running at `http://localhost:4173/` for local desktop verification.

#### 2. Live Deployment Preparation (Netlify Drop)
- **Distribution Bundle Audit (`dist/`)**:
  - Fully populated with `index.html` (relative paths `./assets/*`), `sw.js` (service worker v12), `manifest.webmanifest`, `favicon.ico`, and all 4 original PNG icons (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`).
- **Zero Exposure Guarantee**:
  - No accounts were created, no repositories were pushed, and no secrets or private data were exposed.
  - The project is packaged so the user can drag and drop `dist/` directly onto [app.netlify.com/drop](https://app.netlify.com/drop) to publish an HTTPS link in under 2 minutes.

#### 3. Real-Device QA Protocol (Automated vs. Manual Distinction)
- **Automated QA (Completed & Verified)**:
  - 8/8 automated tests in headless Google Chrome passed with zero failures, zero console errors, and zero network leaks.
- **Manual Real-Device QA (Required by User upon Publishing)**:
  - **Laptop Testing**: Web Audio first-gesture unlock, all 5 explorable locations (`CollegeScene`, `CupgsInteriorScene`, `CanteenInteriorScene`, `HimalayaInteriorScene`, `HanumanVatikaScene`), Rocky outfit swaps at wardrobe, bed resting clock, NightLine proposals, Walk-Together Mode (`[F]`), and Journal backup export/restore.
  - **Physical Phone Testing (Android & iOS)**: Landscape full-screen view, responsive viewport scaling, pixel-art virtual D-pad and dedicated `[E]` button, PWA installation via browser menu ("Add to Home screen"), and offline reload verification in Airplane Mode.

#### 4. Chapter 5 Framework Status
- **Context**: Navigating a long-distance relationship between Kerala and Odisha following graduation in May 2026.
- **Strict Authenticity Rule**: **Zero fictional memories, conversations, or dates have been authored.** The technical framework is pre-wired and dormant:
  - `CHAPTER_5_META` structure configured in `StoryManager`.
  - Quest ID convention: `q_ch5_*`.
  - NightLine event trigger hook: `ch5_long_distance` in `PhoneMessengerModal.jsx`.
  - Reserved chronological slot in Relationship Timeline distinguishing post-graduation events.
- Ready to author when real dates, message logs, and memories are provided.

---

### Modified & Created Files

| File | Status | Description |
| :--- | :--- | :--- |
| `DEVELOPMENT_LOG.md` | **Updated** | Recorded Milestone 14 release verification, test runs, Netlify Drop status, and Real-Device QA protocol. |
| `README.md` | **Updated** | Verified deployment checklist, Manual QA checklist (laptop & phone), and Chapter 5 roadmap. |
| `dist/` | **Built & Verified** | Complete, release-ready PWA distribution bundle ready for instant Netlify Drop deployment. |

---

### Exact Run Commands

```powershell
# Navigate to the project root
cd C:\Users\spyan\.gemini\antigravity\scratch\our-little-world

# Build production bundle (output in dist/)
npm run build

# Run automated Playwright E2E browser test suite (8 tests)
npm run test:e2e

# Preview production build locally (http://localhost:4173)
npm run preview
```

---

### Deployment Status
- **Repository Remote**: `origin` -> `https://github.com/turanya/our-little-world.git` (branch `main`).
- **Pushed Commit**: `8125d04` (`feat: Our Little World v1.0.0 release candidate (Milestones 1-14)`).
- **GitHub Pages Auto-Deploy**: The `.github/workflows/deploy-pages.yml` workflow is active on `main`. To publish live on GitHub Pages:
  - In your repository, go to **Settings → Pages → Build and deployment → Source**, and select **GitHub Actions**.
  - Your game will be live at: `https://turanya.github.io/our-little-world/`.
- **Alternative 1-Minute Live Deploy**: You can also drag-and-drop the pre-built `dist/` folder onto [app.netlify.com/drop](https://app.netlify.com/drop) anytime.

---

### LLM / GPT Handover Context (Copy & Paste for Future AI Sessions)

```markdown
# PROJECT HANDOVER: Our Little World (Milestones 1–14 Complete)

## 1. Project Overview & Architecture
- **Title**: Our Little World (2D Pixel-Art Romantic Adventure RPG)
- **Tech Stack**: React 18, Vite 6, Phaser 3.90.0, Web Audio API, PWA (Service Worker v12 + Web App Manifest)
- **Root Path**: `C:\Users\spyan\.gemini\antigravity\scratch\our-little-world`
- **Output Bundle**: `dist/` (chunk split: `vendor-phaser`, `vendor-react`, `vendor-react-dom`, `index`)

## 2. Mandatory Canonical Rules & Lore (DO NOT DEVIATE)
- **Protagonist**: Rocky (5'11" athletic build, Indian brown skin, straight black hair, glasses). Playable character. Outfits: Casual (T-shirt/track pants) & Formal (Oxford blue shirt/trousers) swappable at hostel wardrobe.
- **NPC Companion**: Anya (5'6", fair skin, round face, thin silky black hair to waist, brown elbow-length shirt, beige baggy trousers). Scheduled across campus, or walks alongside Rocky in Walk-Together Mode (`[F]`) after June 5, 2023.
- **Campus Setting**: BPUT Rourkela (3328x2048 px) + 4 Enterable Interiors (`CupgsInteriorScene`, `CanteenInteriorScene`, `HimalayaInteriorScene`, `HanumanVatikaScene`).
- **Historical Hostel Boundary**: Himalaya Hall (Boys' Hostel) and Ganga Hall (Girls' Hostel) are structurally connected, but the connecting doors are permanently sealed. Rocky NEVER enters Ganga Hall; Anya NEVER enters Himalaya Hall.

## 3. Story Chapters & Memories (100% Implemented)
- **Chapter 1 — First Encounters**:
  - Memory 1: First Sight in CSE after ECE branch upgrade (Classroom A seating).
  - Memory 2: The BEE Notes Excuse (BPUT Park).
  - Memory 3: December 6, 2022 (BEE notes PDF, Gojo anime sticker reply).
- **Chapter 2 — The Midnight Proposal (December 11, 2022 • 12:00 AM)**:
  - Memory 4: Midnight message exchange in Himalaya Hall via NightLine retro phone UI.
- **Chapter 3 — June 5, 2023**:
  - Memory 5: Proposal initiated by Anya via NightLine. Unlocks `relationship_official = true` and Walk-Together Mode (`[F]`).
- **Chapter 4 — First Date at Hanuman Vatika**:
  - Memory 6: Peaceful temple gardens in the context of Hanuman Puja (labeled: *Date not specified*).
- **Chapter 5 — Architectural Framework (Prepared, NOT Authored)**:
  - Context: Kerala <-> Odisha long-distance relationship after graduation in May 2026.
  - STRICT RULE: Zero fabricated dialogue or dates. Technical hooks (`CHAPTER_5_META`, `q_ch5_*`, `ch5_long_distance`) are prepared for real user details.

## 4. Key Systems
- **Journal & Scrapbook (`[J]`)**: Quest log, side-effect-free memory replay, relationship timeline (confirmed dates vs. undated), local couple photo attachments.
- **Backup System**: Full export/import of story progress + scrapbook photos via JSON (`BackupManager.js`) with preview & confirmation. Zero cloud upload (100% private in `localStorage`).
- **Atmosphere & Sound**: Dynamic time-of-day tints (Morning, Afternoon, Evening lamp glows) + procedural Web Audio ambient soundscapes (birdsong, crickets, phone chimes) synced with `[N]` mute.
- **PWA & Offline**: Standalone landscape display, custom pixel-art icons, network-first navigation cache policy in `sw.js`.

## 5. Verified QA & Build Status
- `npm run build`: Exit 0 (71 modules transformed in 7.35s).
- `npm run test:e2e`: Exit 0 (8/8 Playwright tests passed in 44.1s across desktop-chrome & mobile-landscape).
- `npm run preview`: Verified running at `http://localhost:4173/`.
- Zero console errors, zero external requests, zero privacy leaks.
- Git Status: Pushed to `https://github.com/turanya/our-little-world.git` (branch `main`, commit `8125d04`).
- Hosting Options: GitHub Pages (`.github/workflows/deploy-pages.yml`), Netlify Drop (`dist/`), or Vercel.
```

---

## Milestone 16: Magical Firefly Quest Navigation System ✨ (Completed)

### 1. Overview & Core Concept
Implemented an enchanting, living pixel-art **Firefly Navigation System** that guides Rocky towards his active quest destination:
- **Magical Companions**: Warm golden-yellow glowing bodies (`#ffd54f`, `#ffe082`, `#fff59d`), soft amber radial illumination halos (`#ffb300`), tiny animated fluttering wings (20Hz oscillating vectors), and gentle vertical/horizontal sine-wave bobbing.
- **Sparkling Particle Trails**: Trailing golden stardust sparks that fade and drift naturally downward behind the cluster.
- **A* Walkable Grid Pathfinding**: Built `PathfindingSystem.js` with binary min-heap A* navigation on 32px tile grids, strict orthogonal corner protection (diagonal moves require both flanking cells clear), and line-of-sight raycast path smoothing so fireflies glide naturally along roads and around corners without zig-zagging.
- **Hostel Grounds & Obstacle Respect**: Never guides Rocky through walls, furniture, buildings, or restricted areas (`BPUT_RESTRICTED_FOLLOW_ZONES` strictly guarded).
- **Inter-Scene Destination Resolver**: Built `QuestDestinationResolver.js` supporting Chapters 1–5. Directs Rocky to doorway transitions (e.g., CUPGS/Canteen/Hostel exit doors) when the objective is outside, to the BPUT Main Gate when traveling between towns/malls, and to the exact in-scene objective (e.g., Classroom A, BPUT Park bench, Cinema box office, Food Court).
- **Living Companion Behaviors**:
  - **Leading**: Cluster floats ~75px ahead of Rocky along the calculated path.
  - **Patience & Waiting**: If Rocky stops, fireflies settle ~50px ahead along the path in a peaceful hovering bob. If Rocky lags behind (> 140px), they hold position and pulse gently.
  - **Guiding Back**: If Rocky wanders off-path (> 115px), the scout firefly sweeps back toward Rocky to guide him, while the route smoothly recalculates.
  - **Celebratory Arrival**: When Rocky reaches within 42px of the target, fireflies perform an enchanting celebratory spiral with a golden spark burst before gracefully dissolving upward.
- **Player Controls & Optional Toggle**:
  - Desktop: Keyboard shortcut `[G]` toggles guidance ON/OFF instantly.
  - Mobile & Laptop: Interactive pixel-art toggle pill `[✨ Guide: ON / OFF]` in the HUD right below the active quest objective.
  - Persistence: Guidance preference is saved in localStorage (`firefly_guidance_disabled`) and preserved across portable JSON backups.
  - Fully optional: Rocky retains 100% full movement control; fireflies never force or hijack player movement.
- **Story & Audio Polish**:
  - First-time discovery moment displays a gentle, whimsical toast banner and plays a procedural harmonic chime via Web Audio API (`audioSystem.playFireflyChime()`, E6 -> G#6 -> B6 chords), respecting the `[N]` mute toggle. Zero fabricated relationship lore.
- **PWA Cache**: Bumped Service Worker to `v21` in `public/sw.js`.

---

### Modified & Created Files

| File | Status | Description |
| :--- | :--- | :--- |
| `src/game/systems/PathfindingSystem.js` | **Created** | High-performance A* pathfinder with binary min-heap, diagonal corner guard, obstacle/hostel avoidance, and line-of-sight raycast smoothing. |
| `src/game/systems/QuestDestinationResolver.js` | **Created** | Centralized quest destination resolver routing Chapters 1–5 across campus, doorways, Main Gate, and interior objectives. |
| `src/game/systems/FireflyNavigationSystem.js` | **Created** | Core entity & rendering system: golden-yellow fireflies, wings, amber halos, spark trails, leading/waiting/off-path/arrival behaviors, depth 150. |
| `src/game/systems/HUDSystem.js` | **Modified** | Added interactive `[✨ Guide: ON/OFF]` toggle widget, `showToast()` banner, `[G]` hotkey handler, and controls hint integration. |
| `src/game/systems/AudioSystem.js` | **Modified** | Added `playFireflyChime()` procedural Web Audio harmonic bell chord. |
| `src/game/systems/StoryManager.js` | **Modified** | Added `isFireflyGuidanceEnabled()`, `setFireflyGuidanceEnabled()`, `toggleFireflyGuidance()`, and `firefly_guidance` event dispatch. |
| `src/game/world/HimalayaInteriorMap.js` | **Modified** | Added `this.obstacleRects` tracking in `addObstacle()` for consistent indoor pathfinding. |
| `src/game/scenes/CollegeScene.js` | **Modified** | Integrated `FireflyNavigationSystem` with lifecycle management. |
| `src/game/scenes/CupgsInteriorScene.js` | **Modified** | Integrated `FireflyNavigationSystem` with lifecycle management. |
| `src/game/scenes/CanteenInteriorScene.js` | **Modified** | Integrated `FireflyNavigationSystem` with lifecycle management. |
| `src/game/scenes/HimalayaInteriorScene.js` | **Modified** | Integrated `FireflyNavigationSystem` with lifecycle management. |
| `src/game/scenes/HanumanVatikaScene.js` | **Modified** | Integrated `FireflyNavigationSystem` with lifecycle management. |
| `src/game/scenes/PlutoneMallScene.js` | **Modified** | Integrated `FireflyNavigationSystem` with lifecycle management. |
| `public/sw.js` | **Modified** | Bumped PWA Service Worker cache version to `v21`. |
| `tests/firefly.test.mjs` | **Created** | Comprehensive 12-test unit test suite covering pathfinding, obstacles, hostel avoidance, smoothing, destinations, toggle, off-path re-route, and backup compatibility. |
| `tests/e2e/game.spec.js` | **Modified** | Added Test 7 for Milestone 16 verifying live firefly guidance, [G] hotkey, HUD button, patience, and storage persistence. |
| `README.md` | **Updated** | Documented Milestone 16 features and controls. |
| `DEVELOPMENT_LOG.md` | **Updated** | Documented complete architecture, test commands, results, and limitations. |

---

### Test Results & Verification

1. **Milestone 16 Automated Unit Test Suite (`node tests/firefly.test.mjs`)**:
   - **Result**: **12/12 tests PASSED** with exit code 0.
   - Test 1: Unobstructed pathfinding & raycast smoothing.
   - Test 2: Solid obstacle & wall collision avoidance (no cutting corners).
   - Test 3: Restricted hostel grounds protection (`BPUT_RESTRICTED_FOLLOW_ZONES`).
   - Test 4: Nearest walkable point spiral fallback for blocked destinations.
   - Test 5: Chapter 1 quest destination resolution & doorway transitions.
   - Test 6: Chapters 2–5 quest destinations & inter-scene Main Gate transitions.
   - Test 7: Firefly guidance persistence & toggle events.
   - Test 8: Off-path detection (> 110px) and real-time route re-planning.
   - Test 9: Firefly cluster waiting & patience math when Rocky lags behind.
   - Test 10: Destination arrival celebration threshold (< 42px).
   - Test 11: Inactive or non-travel quests spawning zero fireflies.
   - Test 12: Full save/backup compatibility (7 memories + fireflies preserved across export/import).
2. **Production Build (`npm run build`)**:
   - **Result**: Passed with **Exit code 0** (78 modules transformed in 8.80s, zero syntax or bundling errors).

---

## Bug Fix: Firefly Navigation — Overhaul Formation to Strictly Lead Ahead Along Forward Path Tangent

### 1. Root Cause Analysis
During manual gameplay verification, the firefly navigation system exhibited follower/trailing behavior rather than acting as a guide leading ahead of Rocky. Investigation revealed four distinct root causes:
1. **Discrete Waypoint Indexing (`closestIdx`) on Raycast-Smoothed Paths**:
   - `smoothPath()` produces long straight-line segments (e.g. from waypoint A to waypoint B).
   - `closestIdx` picked whichever discrete waypoint was closest to Rocky. Whenever Rocky passed waypoint A and walked along segment AB, `closestIdx` remained at A until Rocky passed the halfway point.
   - Advancing `leadDistance = 75px` from waypoint A meant the lead target remained at `A + 75px`. If Rocky had already walked 150px past A, the target was computed 75px **behind** Rocky, causing fireflies to trail behind and chase him.
2. **Scout Swooping Backward Target**:
   - In `updateFireflies()`, when Rocky was off-path or lagging, the scout's target was calculated as `(leader.x + player.x) * 0.5`, explicitly flying backward toward Rocky and hovering over him like a companion pet.
3. **Static World Coordinates for Cluster Offsets**:
   - Flankers and Scout used fixed Cartesian offsets (`{ offsetX: -10, offsetY: 7 }`, `{ offsetX: 0, offsetY: -11 }`) in world space rather than offsets aligned to the forward path tangent vector.
   - Moving South or West flipped the visual formation: positive Y offsets placed flankers ahead and the scout behind the leader, collapsing the leading wedge.
4. **Static Downward Spark Particle Velocity**:
   - Particles were given fixed downward drift (`vy: 12 + Math.random() * 14`) regardless of travel direction. When moving South, sparks fell in front of the leader rather than trailing backward toward Rocky.

### 2. Architecture & Fix Implementation
1. **Continuous Polyline Segment Projection (`findProjectedPointOnPath`)**:
   - Created pure mathematical projection in `PathfindingSystem.js`.
   - Projects Rocky's coordinates `(player.x, player.y)` onto the polyline path with sub-pixel precision: computes parameter `t = clamp(proj, 0, 1)`, exact projected coordinate `projPt`, segment index `segIndex`, forward unit tangent vector `(tangentX, tangentY)`, and orthogonal normal vector `(normalX, normalY)`.
2. **Forward Path Advance Along Polylines (`advanceAlongPath`)**:
   - Accurately steps forward along consecutive path segments from `projPt` by `advanceDist`.
   - Naturally rounds 90° corners, corridors, and intersections, returning the exact lookahead point and forward tangent.
3. **Tangent-Oriented Leading Formation (`calculateFireflyLeadingFormation`)**:
   - **Leader**: Centers at `leadDistance = 75px` strictly ahead along the path tangent.
   - **Scout (Vanguard)**: Advances `leadDistance + 26px = 101px` ahead along the path. Because it rounds corners first, the Scout visibly signals turns and corridor changes before Rocky and the cluster arrive.
   - **Flankers (Wings)**: Trailing wedge positioned `14px` behind leader along the path tangent, offset `±12px` along the normal vector.
   - Formation is strictly between 61px and 101px **ahead** of Rocky in all directions (East, West, South, North, diagonals).
4. **Dynamic Speed Scaling & Staying Ahead**:
   - Leader base speed increased to 200 px/s (faster than Rocky's 144 px/s); Scout base speed set to 235 px/s.
   - When Rocky approaches (`dist < 75px`), fireflies dynamically accelerate up to 1.8x (`~320 px/s`), ensuring Rocky can never overrun them.
5. **Stationary Waiting & Off-Path Re-Routing**:
   - When Rocky stops, fireflies hold their formation 75px ahead and bob harmonically, never settling behind.
   - When Rocky diverges (> 90px from the route), pathfinding immediately recalculates from Rocky's new position.
6. **Path-Opposite Particle Stream**:
   - Sparks are emitted with velocity pointing opposite to the path tangent (`-tangentX, -tangentY`) with slight airy buoyancy, creating a stardust trail guiding Rocky forward.
7. **PWA Cache**:
   - Bumped Service Worker cache version to `v22` in `public/sw.js`.

### 3. Verification & Test Results
- **Automated Unit Tests (`node tests/firefly.test.mjs`)**: **12/12 PASSED** with exit code 0.
  - Test 9 verified forward leading in all 4 cardinal directions (East, West, South, North), 90° corner turn anticipation, and stationary waiting.
- **Production Build (`npm run build`)**: **PASSED** with exit code 0.
- **Playwright End-to-End Suite (`npm run test:e2e`)**: **14/14 PASSED** across Desktop Chrome & Mobile Landscape.
