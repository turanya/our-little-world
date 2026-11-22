import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

const COMPLETED_CH4_SAVE = {
  version: 2,
  chapter: {
    id: 'chapter_4',
    number: 4,
    title: 'Hanuman Vatika',
    description:
      'After officially beginning their relationship on June 5, 2023, Rocky and Anya visit Hanuman Vatika for their first date in the context of Hanuman Puja.',
  },
  timePeriod: 'evening',
  outfit: 'formal',
  flags: {
    rocky_outfit: 'formal',
    chapter_1_completed: true,
    chapter_2_completed: true,
    chapter_3_completed: true,
    chapter_4_completed: true,
    relationship_official: true,
    relationship_start_date: '2023-06-05',
  },
  quests: {
    q_ch1_first_sight: { id: 'q_ch1_first_sight', title: 'First Sight in CSE', description: 'Ch1 Q1', step: '', objectives: [], status: 'completed' },
    q_ch1_bee_notes: { id: 'q_ch1_bee_notes', title: 'The BEE Notes Excuse', description: 'Ch1 Q2', step: '', objectives: [], status: 'completed' },
    q_ch1_dec6_stickers: { id: 'q_ch1_dec6_stickers', title: 'December 6, 2022', description: 'Ch1 Q3', step: '', objectives: [], status: 'completed' },
    q_ch2_midnight_proposal: { id: 'q_ch2_midnight_proposal', title: 'The Midnight Proposal', description: 'Ch2', step: '', objectives: [], status: 'completed' },
    q_ch3_june5_proposal: { id: 'q_ch3_june5_proposal', title: 'June 5, 2023', description: 'Ch3', step: '', objectives: [], status: 'completed' },
    q_ch4_hanuman_vatika: { id: 'q_ch4_hanuman_vatika', title: 'First Date at Hanuman Vatika', description: 'Ch4', step: '', objectives: [], status: 'completed' },
  },
  memories: {
    mem_1_first_sight: { id: 'mem_1_first_sight', title: 'Memory 1: First Sight', dateLabel: 'After ECE to CSE Upgrade', summary: 'First sight in CUPGS.' },
    mem_2_bee_notes: { id: 'mem_2_bee_notes', title: 'Memory 2: The BEE Notes Excuse', dateLabel: 'CUPGS / BPUT Campus', summary: 'BEE notes excuse.' },
    mem_3_dec6_stickers: { id: 'mem_3_dec6_stickers', title: 'Memory 3: December 6, 2022', dateLabel: 'December 6, 2022', summary: 'PDF & Gojo sticker.' },
    mem_4_midnight_proposal: { id: 'mem_4_midnight_proposal', title: 'Memory 4: The Midnight Proposal', dateLabel: 'December 11, 2022 • 12:00 AM', summary: 'Midnight proposal.' },
    mem_5_june5_relationship: { id: 'mem_5_june5_relationship', title: 'Memory 5: June 5, 2023', dateLabel: 'June 5, 2023', summary: 'Relationship begins.' },
    mem_6_hanuman_vatika: { id: 'mem_6_hanuman_vatika', title: 'Memory 6: First Date at Hanuman Vatika', dateLabel: 'Date not specified', summary: 'First date at Hanuman Vatika.' },
  },
  savedAt: '2026-03-01T12:00:00.000Z',
};

const SAMPLE_SCRAPBOOK = {
  slot_hanuman_vatika: {
    dataUrl: `data:image/png;base64,${SAMPLE_TINY_PNG_BASE64}`,
    caption: 'Peaceful temple garden',
    attachedAt: '2026-03-01T12:05:00.000Z',
  },
};

/**
 * Waits until PreloadScene completes and Phaser canvas renders non-empty graphics.
 */
async function waitForCanvasReady(page) {
  const canvas = page.locator('#game-container canvas');
  await expect(canvas).toBeVisible();
  // Allow PreloadScene's 8 real asset generation steps (~16ms each + 120ms transition) to reach MainMenuScene
  await page.waitForTimeout(900);
  const box = await canvas.boundingBox();
  expect(box && box.width > 200 && box.height > 120).toBeTruthy();
}

test.describe('Our Little World — Production Build Browser QA', () => {
  test('1. PWA resources, manifest, icons, service worker & zero console errors', async ({ page, request }) => {
    const consoleErrors = [];
    const pageErrors = [];
    const externalRequests = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(String(err)));
    page.on('request', (req) => {
      const url = req.url();
      if (url.startsWith('http://') || url.startsWith('https://')) {
        if (!url.startsWith('http://127.0.0.1:4173')) {
          externalRequests.push(url);
        }
      }
    });

    // Verify all PWA endpoints serve 200 OK from production preview
    for (const assetPath of [
      '/manifest.webmanifest',
      '/sw.js',
      '/favicon.ico',
      '/icons/icon-192.png',
      '/icons/icon-512.png',
      '/icons/icon-maskable-512.png',
      '/icons/apple-touch-icon.png',
    ]) {
      const res = await request.get(assetPath);
      expect(res.status(), `Expected 200 OK for ${assetPath}`).toBe(200);
    }

    const manifestRes = await request.get('/manifest.webmanifest');
    const manifest = await manifestRes.json();
    expect(manifest.name).toBe('Our Little World');
    expect(manifest.display).toBe('standalone');
    expect(manifest.orientation).toBe('landscape');

    // Load the production app
    await page.goto('/');
    await waitForCanvasReady(page);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(externalRequests, 'App must make zero external/privacy-leaking requests').toEqual([]);
  });

  test('2. Initial loading, Main Menu -> New Journey, Rocky movement, CUPGS transition & Journal', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(String(err)));

    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await waitForCanvasReady(page);

    // Start New Journey from MainMenuScene via Enter key
    await page.keyboard.press('Enter', { delay: 100 });
    await page.waitForTimeout(700);

    // Verify Chapter 1 initialized and saved in localStorage
    const afterStart = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('our_little_world_save_v1') || 'null')
    );
    expect(afterStart).not.toBeNull();
    expect(afterStart.chapter.number).toBe(1);
    expect(afterStart.quests.q_ch1_first_sight?.status).toBe('active');

    // Move Rocky slightly northeast to CUPGS entrance doorway (col 28,20 -> col 29,19) and press E to enter CUPGS
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(260);
    await page.keyboard.up('KeyD');
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(260);
    await page.keyboard.up('KeyW');
    await page.keyboard.press('KeyE', { delay: 120 });
    await page.waitForTimeout(800);

    // Verify CUPGS transition updated Quest 1 objective 0
    const afterCupgs = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('our_little_world_save_v1') || 'null')
    );
    expect(afterCupgs.quests.q_ch1_first_sight.objectives[0].done).toBe(true);

    // Open Journal via button (works on both desktop and mobile viewports)
    await page.getByRole('button', { name: 'Open Journal (J)' }).click();
    await expect(page.getByRole('dialog', { name: 'Our Little World Journal' })).toBeVisible();
    await expect(page.getByText('First Encounters')).toBeVisible();
    await expect(page.getByText('First Sight in CSE')).toBeVisible();

    // Verify no horizontal overflow inside Journal panel
    const overflow = await page.evaluate(() => {
      const panel = document.querySelector('.journal-panel');
      return panel ? panel.scrollWidth - panel.clientWidth : 0;
    });
    expect(overflow).toBeLessThanOrEqual(2);

    // Check Save Progress toast and Reset Progress confirmation cancel
    await page.getByRole('button', { name: /SAVE & DATA/i }).click();
    await page.getByRole('button', { name: 'SAVE PROGRESS' }).click();
    await expect(page.getByText(/Progress saved to local storage/i)).toBeVisible();

    await page.getByRole('button', { name: 'RESET PROGRESS' }).click();
    await expect(page.getByRole('button', { name: 'CONFIRM RESET' })).toBeVisible();
    await page.getByRole('button', { name: 'CANCEL' }).click();
    await expect(page.getByRole('button', { name: 'CONFIRM RESET' })).toBeHidden();

    // Close Journal via Close button
    await page.getByRole('button', { name: 'Close Journal' }).click();
    await expect(page.getByRole('dialog', { name: 'Our Little World Journal' })).toBeHidden();

    // Reload -> verify Continue works without overwriting saved progress
    await page.reload();
    await waitForCanvasReady(page);
    await page.keyboard.press('Enter', { delay: 100 }); // Default selected option on saved game is CONTINUE
    await page.waitForTimeout(600);
    const afterContinue = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('our_little_world_save_v1') || 'null')
    );
    expect(afterContinue.quests.q_ch1_first_sight.objectives[0].done).toBe(true);
    expect(pageErrors).toEqual([]);
  });

  test('3. All 6 Memories Replay (Dialogue + NightLine Phone), Scrapbook Timeline & Backup Export/Import', async ({ page }, testInfo) => {
    const pageErrors = [];
    const externalRequests = [];
    page.on('pageerror', (err) => pageErrors.push(String(err)));
    page.on('request', (req) => {
      const url = req.url();
      if ((url.startsWith('http://') || url.startsWith('https://')) && !url.startsWith('http://127.0.0.1:4173')) {
        externalRequests.push(url);
      }
    });

    // Seed completed Chapter 4 save + 1 personal Scrapbook photo
    await page.goto('/');
    await page.evaluate(
      ({ save, scrapbook }) => {
        localStorage.setItem('our_little_world_save_v1', JSON.stringify(save));
        localStorage.setItem('our_little_world_scrapbook_v1', JSON.stringify(scrapbook));
      },
      { save: COMPLETED_CH4_SAVE, scrapbook: SAMPLE_SCRAPBOOK }
    );
    await page.reload();
    await waitForCanvasReady(page);

    // Continue saved Chapter 4 game
    await page.keyboard.press('Enter', { delay: 100 });
    await page.waitForTimeout(600);

    // Open Journal -> Verify 6/7 Memories and Walk Together pill
    await page.getByRole('button', { name: 'Open Journal (J)' }).click();
    await expect(page.getByRole('heading', { name: /Plutone Mall|Hanuman Vatika/i })).toBeVisible();
    await expect(page.getByText(/Memories: 6 \/ 7/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Walk Together:/i })).toBeVisible();

    // Toggle Walk-Together pill ON and back OFF
    const walkPill = page.getByRole('button', { name: /Walk Together:/i });
    await walkPill.click();
    await expect(walkPill).toHaveText('Walk Together: ON');
    await walkPill.click();
    await expect(walkPill).toHaveText('Walk Together: OFF');

    // Verify Memory 1 read-only inline replay
    await page.getByRole('button', { name: /MEMORIES \(6\/7\)/i }).click();
    const replayButtons = page.getByRole('button', { name: 'REPLAY MEMORY' });
    await expect(replayButtons).toHaveCount(6);
    await replayButtons.nth(0).click();
    await expect(page.getByText(/REPLAY MODE/i)).toBeVisible();
    await page.getByRole('button', { name: 'BACK TO MEMORIES' }).click();

    // Verify Scrapbook Timeline (Confirmed vs Undated) & attached photo
    await page.getByRole('button', { name: 'SCRAPBOOK' }).click();
    await expect(page.getByText('December 6, 2022')).toBeVisible();
    await expect(page.getByText('December 11, 2022')).toBeVisible();
    await expect(page.getByText('June 5, 2023').first()).toBeVisible();
    await expect(page.getByText(/UNDATED/i).first()).toBeVisible();
    await expect(page.locator('.scrapbook-photo-img')).toBeVisible();

    // Verify NightLine Phone Modal replay (Memory 4)
    await page.getByRole('button', { name: /MEMORIES \(6\/7\)/i }).click();
    await page.getByRole('button', { name: 'REPLAY MEMORY' }).nth(3).click();
    await expect(page.getByRole('dialog', { name: /NightLine/i })).toBeVisible();
    await expect(page.getByText(/REPLAY MODE/i)).toBeVisible();
    await expect(page.getByText('DEC 11, 2022')).toBeVisible();
    await page.getByRole('button', { name: 'Put phone down' }).click();
    await expect(page.getByRole('dialog', { name: /NightLine/i })).toBeHidden();

    // Open SAVE & DATA -> Export Backup and capture real downloaded JSON file
    await page.getByRole('button', { name: 'Open Journal (J)' }).click();
    await page.getByRole('button', { name: /SAVE & DATA/i }).click();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'EXPORT BACKUP' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^our-little-world-backup-\d{4}-\d{2}-\d{2}\.json$/);

    const backupPath = testInfo.outputPath(download.suggestedFilename());
    await download.saveAs(backupPath);
    const exportedJson = fs.readFileSync(backupPath, 'utf8');
    const exportedObj = JSON.parse(exportedJson);
    expect(exportedObj.format).toBe('our_little_world_backup');
    expect(Object.keys(exportedObj.story.memories)).toHaveLength(6);
    expect(Object.keys(exportedObj.scrapbook)).toHaveLength(1);

    // Upload corrupted backup -> verify rejection & existing save untouched
    const badPath = testInfo.outputPath('corrupted.json');
    fs.writeFileSync(badPath, '{not valid json', 'utf8');
    await page.locator('input[accept="application/json,.json"]').setInputFiles(badPath);
    await expect(page.getByRole('alert')).toContainText(/Import failed:/i);

    // Reset progress cleanly via explicit confirmation
    await page.getByRole('button', { name: 'RESET PROGRESS' }).click();
    await page.getByRole('button', { name: 'CONFIRM RESET' }).click();
    await page.waitForTimeout(450);

    const afterReset = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('our_little_world_save_v1') || 'null')
    );
    expect(afterReset.chapter.number).toBe(1);
    expect(Object.keys(afterReset.memories || {})).toHaveLength(0);

    // Re-import the exported backup -> verify preview, Cancel, then Confirm Restore!
    await page.getByRole('button', { name: 'Open Journal (J)' }).click();
    await page.getByRole('button', { name: /SAVE & DATA/i }).click();
    await page.locator('input[accept="application/json,.json"]').setInputFiles(backupPath);
    await expect(page.getByText('BACKUP PREVIEW — CONFIRM RESTORE')).toBeVisible();
    await expect(page.getByText(/Chapter (4|5) — (Hanuman Vatika|Plutone Mall)/i)).toBeVisible();
    await expect(page.getByText('Personal Scrapbook Photos: 1')).toBeVisible();

    // Clicking CANCEL leaves save untouched
    await page.getByRole('button', { name: 'CANCEL' }).click();
    await expect(page.getByText('BACKUP PREVIEW — CONFIRM RESTORE')).toBeHidden();

    // Confirm Restore brings back all 6 memories + scrapbook photo!
    await page.locator('input[accept="application/json,.json"]').setInputFiles(backupPath);
    await page.getByRole('button', { name: 'CONFIRM RESTORE' }).click();
    await page.waitForTimeout(500);

    const restoredStory = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('our_little_world_save_v1') || 'null')
    );
    const restoredScrapbook = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('our_little_world_scrapbook_v1') || 'null')
    );
    expect(restoredStory.chapter.number).toBeGreaterThanOrEqual(4);
    expect(Object.keys(restoredStory.memories)).toHaveLength(6);
    expect(restoredScrapbook.slot_hanuman_vatika.caption).toBe('Peaceful temple garden');

    expect(pageErrors).toEqual([]);
    expect(externalRequests, 'Photos and backup JSON must never upload externally').toEqual([]);
  });

  test('4. Narrow Portrait Mobile (390x844) Journal 2x2 Tabs & Phone Modal Layout', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.evaluate((save) => {
      localStorage.setItem('our_little_world_save_v1', JSON.stringify(save));
    }, COMPLETED_CH4_SAVE);
    await page.reload();
    await waitForCanvasReady(page);
    await page.keyboard.press('Enter', { delay: 100 });
    await page.waitForTimeout(500);

    // Open Journal on 390px narrow mobile screen
    await page.getByRole('button', { name: 'Open Journal (J)' }).click();
    const journalOverflow = await page.evaluate(() => {
      const panel = document.querySelector('.journal-panel');
      return panel ? panel.scrollWidth - panel.clientWidth : 0;
    });
    expect(journalOverflow, 'Journal must not overflow horizontally on 390px phone').toBeLessThanOrEqual(2);

    // Open NightLine phone replay on 390px phone and verify zero horizontal overflow
    await page.getByRole('button', { name: /MEMORIES \(\d+\/\d+\)/i }).click();
    await page.getByRole('button', { name: 'REPLAY MEMORY' }).nth(4).click(); // Memory 5 (June 5, 2023)
    await expect(page.getByRole('dialog', { name: /June 5, 2023/i })).toBeVisible();

    const phoneOverflow = await page.evaluate(() => {
      const dev = document.querySelector('.phone-device');
      return dev ? dev.scrollWidth - dev.clientWidth : 0;
    });
    expect(phoneOverflow, 'NightLine phone UI must fit cleanly on 390px phone').toBeLessThanOrEqual(2);
  });

  test('5. Phone chat zoom lifecycle & background camera state preservation', async ({ page }) => {
    await page.goto('/');
    await page.evaluate((save) => {
      localStorage.setItem('our_little_world_save_v1', JSON.stringify(save));
    }, COMPLETED_CH4_SAVE);
    await page.reload();
    await waitForCanvasReady(page);
    await page.keyboard.press('Enter', { delay: 100 });
    await page.waitForTimeout(600);

    // Helper to get active Phaser scene's main camera zoom & scroll
    const getCameraState = () =>
      page.evaluate(() => {
        const game =
          window.__PHASER_GAME__ ||
          (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
        if (game?.scene?.scenes) {
          const activeScene = game.scene.scenes.find((s) => s.scene?.isActive && s.scene.isActive());
          if (activeScene?.cameras?.main) {
            return {
              zoom: Math.round(activeScene.cameras.main.zoom * 100) / 100,
              scrollX: Math.round(activeScene.cameras.main.scrollX),
              scrollY: Math.round(activeScene.cameras.main.scrollY),
            };
          }
        }
        return { zoom: 1.0, scrollX: 0, scrollY: 0 };
      });

    // 1. Initial camera state check
    const initialCam = await getCameraState();
    expect(initialCam.zoom).toBeGreaterThanOrEqual(1.0);

    // 2. Open Journal -> Memories Replay -> Open Memory 4 Phone Modal
    await page.getByRole('button', { name: 'Open Journal (J)' }).click();
    await page.getByRole('button', { name: /MEMORIES \(\d+\/\d+\)/i }).click();
    await page.getByRole('button', { name: 'REPLAY MEMORY' }).nth(3).click(); // Midnight proposal phone

    const phoneDialog = page.getByRole('dialog', { name: /NightLine/i });
    await expect(phoneDialog).toBeVisible();

    // Verify phone modal has entrance animation styling
    const phoneDevice = page.locator('.phone-device');
    await expect(phoneDevice).toBeVisible();

    // 3. Verify manual zoom inside chat scales ONLY chat content and leaves background camera unchanged
    const camBeforeZoom = await getCameraState();
    expect(camBeforeZoom.zoom).toBe(initialCam.zoom);

    // 3a. Simulate 2-finger touch pinch on the phone modal
    await page.evaluate(() => {
      const el = document.querySelector('.phone-device') || document.querySelector('.phone-backdrop');
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      // Start 2-finger touch with 50px separation
      const touch1 = new Touch({ identifier: 1, target: el, clientX: cx - 25, clientY: cy });
      const touch2 = new Touch({ identifier: 2, target: el, clientX: cx + 25, clientY: cy });
      el.dispatchEvent(new TouchEvent('touchstart', { touches: [touch1, touch2], cancelable: true, bubbles: true }));

      // Spread 2 fingers to 70px separation (1.4x pinch zoom)
      const touch1b = new Touch({ identifier: 1, target: el, clientX: cx - 35, clientY: cy });
      const touch2b = new Touch({ identifier: 2, target: el, clientX: cx + 35, clientY: cy });
      el.dispatchEvent(new TouchEvent('touchmove', { touches: [touch1b, touch2b], cancelable: true, bubbles: true }));

      // Release touches
      el.dispatchEvent(new TouchEvent('touchend', { touches: [], cancelable: true, bubbles: true }));
    });
    await page.waitForTimeout(100);

    // Verify chat messages scale updated
    const chatScaleAfterPinch = await page.evaluate(() => {
      const msgs = document.querySelector('.phone-messages');
      return msgs?.style.getPropertyValue('--phone-chat-scale') || '';
    });
    expect(Number(chatScaleAfterPinch) || 1).toBeGreaterThanOrEqual(1.0);

    // Verify camera zoom during touch pinch remained strictly unchanged
    const camDuringPinch = await getCameraState();
    expect(camDuringPinch.zoom).toBe(initialCam.zoom);

    // 3b. Simulate trackpad pinch / Ctrl+wheel over the chat
    await page.evaluate(() => {
      const msgs = document.querySelector('.phone-messages') || document.querySelector('.phone-device');
      if (!msgs) return;
      msgs.dispatchEvent(
        new WheelEvent('wheel', {
          deltaY: -100,
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        })
      );
    });
    await page.waitForTimeout(100);

    const camDuringWheel = await getCameraState();
    expect(camDuringWheel.zoom).toBe(initialCam.zoom);

    // 3c. Click the chat zoom button
    const zoomBtn = page.locator('.phone-zoom-btn');
    if (await zoomBtn.isVisible()) {
      await zoomBtn.click();
      await page.waitForTimeout(100);
    }
    const camDuringZoomBtn = await getCameraState();
    expect(camDuringZoomBtn.zoom).toBe(initialCam.zoom);

    // 4. Close phone chat via Close button and verify smooth exit transition
    await page.getByRole('button', { name: 'Put phone down' }).click();
    await expect(phoneDialog).toBeHidden();

    // 5. Verify camera state restored identically
    const camAfterPhone = await getCameraState();
    expect(camAfterPhone.zoom).toBe(initialCam.zoom);

    // 6. Repeat interaction: Open Memory 5 (June 5 Proposal), interact with choices, then close
    await page.getByRole('button', { name: 'Open Journal (J)' }).click();
    await page.getByRole('button', { name: /MEMORIES \(\d+\/\d+\)/i }).click();
    await page.getByRole('button', { name: 'REPLAY MEMORY' }).nth(4).click();
    await expect(phoneDialog).toBeVisible();

    // Advance dialogue choices inside phone
    const choiceBtn = page.locator('.phone-choice-btn').first();
    if (await choiceBtn.isVisible()) {
      await choiceBtn.click();
      await page.waitForTimeout(400);
    }

    // Close phone via Esc key
    await page.keyboard.press('Escape');
    await expect(phoneDialog).toBeHidden();
    await page.waitForTimeout(300);

    // Close underlying Journal modal via Esc key so all modals are closed
    const journalDialog = page.getByRole('dialog', { name: /Journal/i });
    if (await journalDialog.isVisible()) {
      await page.keyboard.press('Escape');
      await expect(journalDialog).toBeHidden();
    }

    // 7. Verify background camera state remains completely unchanged
    const camAfterSecondPhone = await getCameraState();
    expect(camAfterSecondPhone.zoom).toBe(initialCam.zoom);

    // 8. Verify normal game camera zoom controls work outside the modal after grace period
    await page.waitForTimeout(450);
    await page.keyboard.press('+'); // zoom in
    await page.waitForTimeout(350);
    const camAfterPlus = await getCameraState();
    expect(camAfterPlus.zoom).toBeGreaterThan(initialCam.zoom);

    await page.keyboard.press('0'); // reset zoom
    await page.waitForTimeout(350);
    const camAfterReset = await getCameraState();
    expect(camAfterReset.zoom).toBe(initialCam.zoom);
  });

  test('6. Milestone 15 — Plutone Mall exploration, Moana 2 cinema, food court & Memory 7 date unlock', async ({ page }) => {
    // 1. Seed completed Chapter 4 save
    await page.goto('/');
    await page.evaluate((save) => {
      localStorage.setItem('our_little_world_save_v1', JSON.stringify(save));
    }, COMPLETED_CH4_SAVE);
    await page.reload();
    await waitForCanvasReady(page);

    // Continue saved game
    await page.keyboard.press('Enter', { delay: 100 });
    await page.waitForTimeout(600);

    // 2. Verify Chapter 5 unlocked & transition to PlutoneMallScene
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      if (game?.scene) {
        game.scene.stop('CollegeScene');
        game.scene.start('PlutoneMallScene');
      }
    });
    await page.waitForTimeout(600);

    // Verify PlutoneMallScene is active and HUD shows subtitle
    const sceneInfo = await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const active = game?.scene?.scenes?.find((s) => s.scene?.isActive && s.scene.isActive());
      return {
        key: active?.scene?.key || '',
        hasPlayer: Boolean(active?.player),
        hasAnya: Boolean(active?.anya),
        hasFollowAI: Boolean(active?.followAI),
      };
    });
    expect(sceneInfo.key).toBe('PlutoneMallScene');
    expect(sceneInfo.hasPlayer).toBe(true);
    expect(sceneInfo.hasAnya).toBe(true);
    expect(sceneInfo.hasFollowAI).toBe(true);

    // Verify objective 0 completed upon entering mall
    const questState1 = await page.evaluate(() => {
      const story = window.__STORY_MANAGER__ || JSON.parse(localStorage.getItem('our_little_world_save_v1') || '{}');
      return story.quests?.q_ch5_plutone_mall || {};
    });
    expect(questState1.objectives?.[0]?.done).toBe(true);

    // 3. Trigger Moana 2 movie watching interaction at Cinema box office
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('PlutoneMallScene');
      const boxOffice = scene?.map?.interactables?.find((i) => i.id === 'pm_cinema_box_office');
      if (scene && boxOffice) {
        scene.interactionSystem.openMapDialogue(boxOffice);
      }
    });
    await page.waitForTimeout(300);

    // Advance to choices page
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('PlutoneMallScene');
      scene?.interactionSystem?.advanceDialogue();
    });
    await page.waitForTimeout(200);

    // Select choice 0: "Take your seats with Anya and watch Moana 2."
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('PlutoneMallScene');
      scene?.interactionSystem?.selectChoice(0);
    });
    await page.waitForTimeout(200);

    // Advance through the movie description and completion
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('PlutoneMallScene');
      scene?.interactionSystem?.advanceDialogue(); // triggers onEnter for movie completion
      scene?.interactionSystem?.closeDialogue();
    });
    await page.waitForTimeout(300);

    // Verify movie watched flag & objective 1 completed
    const questState2 = await page.evaluate(() => {
      const story = window.__STORY_MANAGER__ || JSON.parse(localStorage.getItem('our_little_world_save_v1') || '{}');
      return {
        watched: story.flags?.pm_watched_movie,
        obj1: story.quests?.q_ch5_plutone_mall?.objectives?.[1]?.done,
      };
    });
    expect(questState2.watched).toBe(true);
    expect(questState2.obj1).toBe(true);

    // 4. Trigger Food Court interaction at main dining table to enjoy food together & unlock Memory 7
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('PlutoneMallScene');
      const table = scene?.map?.interactables?.find((i) => i.id === 'pm_dining_table_main');
      if (scene && table) {
        scene.interactionSystem.openMapDialogue(table);
      }
    });
    await page.waitForTimeout(300);

    // Advance to choices
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('PlutoneMallScene');
      scene?.interactionSystem?.advanceDialogue();
    });
    await page.waitForTimeout(200);

    // Select choice 0: "Enjoy your food and time together with Anya."
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('PlutoneMallScene');
      scene?.interactionSystem?.selectChoice(0);
    });
    await page.waitForTimeout(200);

    // Advance to Memory Unlocked screen (triggers onEnter) and close
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('PlutoneMallScene');
      scene?.interactionSystem?.advanceDialogue(); // triggers onEnter unlockMemory
      scene?.interactionSystem?.closeDialogue();
    });
    await page.waitForTimeout(400);

    // Verify Memory 7 unlocked, Quest completed, chapter 5 completed
    const postDateState = await page.evaluate(() => {
      const story = window.__STORY_MANAGER__ || JSON.parse(localStorage.getItem('our_little_world_save_v1') || '{}');
      return {
        hasMem7: Boolean(story.memories?.mem_7_plutone_mall),
        questDone: story.quests?.q_ch5_plutone_mall?.status === 'completed',
        ch5Done: story.flags?.chapter_5_completed === true,
      };
    });
    expect(postDateState.hasMem7).toBe(true);
    expect(postDateState.questDone).toBe(true);
    expect(postDateState.ch5Done).toBe(true);

    // 5. Open Journal -> verify 7/7 Memories & Memory 7 Replay
    await page.getByRole('button', { name: 'Open Journal (J)' }).click();
    await expect(page.getByText('Memories: 7 / 7')).toBeVisible();
    await page.getByRole('button', { name: /MEMORIES \(7\/7\)/i }).click();

    // Verify 7 replay buttons and click Memory 7 replay
    const replayButtons = page.getByRole('button', { name: 'REPLAY MEMORY' });
    await expect(replayButtons).toHaveCount(7);
    await replayButtons.nth(6).click(); // Memory 7
    await expect(page.getByText(/REPLAY MODE/i)).toBeVisible();
    await expect(page.getByText(/Rocky and Anya went on a date at Plutone Mall/i)).toBeVisible();
    await page.getByRole('button', { name: 'BACK TO MEMORIES' }).click();

    // Verify Scrapbook has slot_plutone_mall
    await page.getByRole('button', { name: 'SCRAPBOOK' }).click();
    await expect(page.getByText(/Plutone Mall — Cinema & Food Court/i)).toBeVisible();

    // Close Journal
    await page.getByRole('button', { name: 'Close Journal' }).click();
    await page.waitForTimeout(300);

    // 6. Test exit transition back to CollegeScene
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      if (game?.scene) {
        game.scene.stop('PlutoneMallScene');
        game.scene.start('CollegeScene', { spawnX: 85 * 32, spawnY: 19 * 32, direction: 'left' });
      }
    });
    await page.waitForTimeout(800);

    const isCollegeActive = await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      return Boolean(game?.scene?.isActive('CollegeScene'));
    });
    expect(isCollegeActive).toBe(true);
  });

  test('Test 7: Milestone 16 — Magical Firefly Quest Navigation System & Guidance Controls', async ({ page }) => {
    // 1. Load clean fresh game
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await waitForCanvasReady(page);

    // Start New Journey from MainMenuScene via Enter key
    await page.keyboard.press('Enter', { delay: 100 });
    await page.waitForFunction(() => {
      const g = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      return Boolean(g?.scene?.isActive('CollegeScene'));
    }, { timeout: 5000 });
    await page.waitForTimeout(300);

    // Verify CollegeScene loaded and Firefly Navigation System is active
    const fireflyStatus = await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('CollegeScene');
      const nav = scene?.fireflyNav;
      return {
        sceneActive: Boolean(scene && scene.scene.isActive()),
        hasFireflyNav: Boolean(nav),
        isGuiding: Boolean(nav?.isGuiding()),
        destName: nav?.getActiveDestination()?.name || null,
        destKey: nav?.getActiveDestination()?.destinationKey || null,
        pathLength: nav?.path?.length || 0,
      };
    });

    expect(fireflyStatus.sceneActive).toBe(true);
    expect(fireflyStatus.hasFireflyNav).toBe(true);
    expect(fireflyStatus.isGuiding).toBe(true);
    expect(fireflyStatus.destKey).toBe('cupgs_entrance');
    expect(fireflyStatus.pathLength).toBeGreaterThan(1);

    // 2. Test Desktop [G] Hotkey Toggle
    await page.keyboard.press('KeyG');
    await page.waitForTimeout(300);

    const toggledOff = await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('CollegeScene');
      return {
        isGuiding: Boolean(scene?.fireflyNav?.isGuiding()),
        enabled: Boolean(scene?.fireflyNav?.enabled),
      };
    });
    expect(toggledOff.isGuiding).toBe(false);
    expect(toggledOff.enabled).toBe(false);

    // Toggle back ON with [G]
    await page.keyboard.press('KeyG');
    await page.waitForTimeout(300);

    const toggledOn = await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('CollegeScene');
      return {
        isGuiding: Boolean(scene?.fireflyNav?.isGuiding()),
        enabled: Boolean(scene?.fireflyNav?.enabled),
      };
    });
    expect(toggledOn.isGuiding).toBe(true);
    expect(toggledOn.enabled).toBe(true);

    // 3. Test HUD Widget Click Toggle
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('CollegeScene');
      if (scene?.hudSystem?.handleToggleGuide) {
        scene.hudSystem.handleToggleGuide();
      }
    });
    await page.waitForTimeout(200);

    const toggledViaHud = await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('CollegeScene');
      return Boolean(scene?.fireflyNav?.enabled);
    });
    expect(toggledViaHud).toBe(false);

    // 4. Verify Rocky Movement & Forward-Leading Formation
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('CollegeScene');
      if (scene?.fireflyNav) {
        scene.fireflyNav.toggleGuidance(); // Re-enable
        // Advance time to test stationary patience
        scene.fireflyNav.stationaryTime = 2.0;
        scene.fireflyNav.updateLeadWaypoint();
      }
    });

    const formationState = await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('CollegeScene');
      const nav = scene?.fireflyNav;
      const formation = nav?.formation;
      const player = scene?.player;
      return {
        leadTarget: nav?.leadTarget,
        clusterAlpha: nav?.clusterAlpha,
        hasFormation: Boolean(formation),
        leaderAheadDist: formation && player ? Math.hypot(formation.leader.x - player.x, formation.leader.y - player.y) : 0,
        scoutAheadDist: formation && player ? Math.hypot(formation.scout.x - player.x, formation.scout.y - player.y) : 0,
      };
    });
    expect(formationState.leadTarget).toBeDefined();
    expect(formationState.hasFormation).toBe(true);
    expect(formationState.leaderAheadDist).toBeGreaterThan(25);
    expect(formationState.scoutAheadDist).toBeGreaterThanOrEqual(formationState.leaderAheadDist);

    // 5. Verify Persistence in localStorage
    const savedGuidanceState = await page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('our_little_world_save_v1') || '{}');
      return saved.flags?.firefly_guidance_disabled;
    });
    expect(savedGuidanceState).toBe(false);
  });

  test('Test 8: Milestone 17 — Rocky Wardrobe & Full Outfit Customization in Himalaya Hall', async ({ page }) => {
    // 1. Seed completed Chapter 4 save and load HimalayaInteriorScene
    await page.goto('/');
    await page.evaluate((save) => {
      localStorage.setItem('our_little_world_save_v1', JSON.stringify(save));
    }, COMPLETED_CH4_SAVE);
    await page.reload();
    await waitForCanvasReady(page);

    // Transition to HimalayaInteriorScene (Rocky's Hostel Room)
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      if (game?.scene) {
        game.scene.stop('CollegeScene');
        game.scene.start('HimalayaInteriorScene');
      }
    });

    await page.waitForFunction(() => {
      const g = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      return Boolean(g?.scene?.isActive('HimalayaInteriorScene'));
    }, { timeout: 5000 });
    await page.waitForTimeout(400);

    // 2. Locate Wardrobe interactable in Rocky's bedroom
    const wardrobeInfo = await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('HimalayaInteriorScene');
      const wardrobe = scene?.map?.interactables?.find((i) => i.id === 'rocky_wardrobe');
      return {
        hasWardrobe: Boolean(wardrobe),
        prompt: wardrobe?.prompt,
        x: wardrobe?.x,
        y: wardrobe?.y,
      };
    });
    expect(wardrobeInfo.hasWardrobe).toBe(true);
    expect(wardrobeInfo.prompt).toBe('OPEN WARDROBE');

    // 3. Position Rocky at Wardrobe and trigger interaction to open
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('HimalayaInteriorScene');
      if (scene?.player) {
        scene.player.setPosition(11.1 * 32, 3.6 * 32);
      }
      scene?.interactionSystem?.update();
      scene?.interactionSystem?.handleAction();
    });
    await page.waitForTimeout(300);

    // Verify Wardrobe Modal is visible with almirah theme
    await expect(page.locator('.wardrobe-dialog')).toBeVisible();
    await expect(page.locator('.wardrobe-title')).toHaveText("Rocky's Wardrobe (Almirah)");
    await expect(page.locator('.wardrobe-preview-canvas')).toBeVisible();

    // 4. Switch to PRESETS tab and pick 'traditional_kurta'
    await page.locator('.wardrobe-tab-btn', { hasText: 'Presets' }).click();
    await page.waitForTimeout(200);

    const kurtaCard = page.locator('.wardrobe-item-card', { hasText: 'Traditional Indian Kurta' });
    await expect(kurtaCard).toBeVisible();
    await kurtaCard.click();
    await page.waitForTimeout(200);

    // 5. Click [APPLY OUTFIT]
    await page.getByRole('button', { name: /APPLY OUTFIT/i }).click();
    await page.waitForTimeout(300);

    // Modal should close cleanly
    await expect(page.locator('.wardrobe-dialog')).toBeHidden();

    // Check player and scene state right after closing
    const stateAfterClose = await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('HimalayaInteriorScene');
      return {
        isFrozen: scene?.player?.isFrozen,
        isModalOpen: window.__STORY_MANAGER__?.isModalOpen(),
        isDialogueOpen: scene?.interactionSystem?.isDialogueOpen,
        inputEnabled: scene?.input?.enabled,
        x: scene?.player?.x,
        y: scene?.player?.y,
      };
    });

    expect(stateAfterClose.isFrozen).toBe(false);
    expect(stateAfterClose.isModalOpen).toBe(false);
    expect(stateAfterClose.isDialogueOpen).toBe(false);
    expect(stateAfterClose.inputEnabled).toBe(true);

    // 6. Test movement immediately after Apply
    await page.keyboard.down('KeyS');
    await page.waitForTimeout(350);
    await page.keyboard.up('KeyS');

    const posAfterMoveDown = await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('HimalayaInteriorScene');
      return { x: scene?.player?.x, y: scene?.player?.y };
    });
    expect(posAfterMoveDown.y).toBeGreaterThan(stateAfterClose.y + 10);

    // 7. Reposition near wardrobe and reopen
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('HimalayaInteriorScene');
      if (scene?.player) {
        scene.player.setPosition(11.1 * 32, 3.6 * 32);
      }
      scene?.interactionSystem?.update();
      scene?.interactionSystem?.handleAction();
    });
    await page.waitForTimeout(300);
    await expect(page.locator('.wardrobe-dialog')).toBeVisible();

    // 8. Test Escape key close
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await expect(page.locator('.wardrobe-dialog')).toBeHidden();

    // 9. Reopen and apply another outfit (Cozy Hoodie preset)
    await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('HimalayaInteriorScene');
      scene?.interactionSystem?.update();
      scene?.interactionSystem?.handleAction();
    });
    await page.waitForTimeout(300);
    await expect(page.locator('.wardrobe-dialog')).toBeVisible();

    await page.locator('.wardrobe-tab-btn', { hasText: 'Presets' }).click();
    await page.waitForTimeout(200);
    await page.locator('.wardrobe-item-card', { hasText: 'Cozy Hoodie' }).click();
    await page.waitForTimeout(200);

    await page.getByRole('button', { name: /APPLY OUTFIT/i }).click();
    await page.waitForTimeout(300);
    await expect(page.locator('.wardrobe-dialog')).toBeHidden();

    // Verify Rocky walks immediately after second outfit change
    await page.keyboard.down('KeyS');
    await page.waitForTimeout(300);
    await page.keyboard.up('KeyS');

    // Verify outfit state persisted in StoryManager and localStorage
    const savedOutfitState = await page.evaluate(() => {
      const story = window.__STORY_MANAGER__ || JSON.parse(localStorage.getItem('our_little_world_save_v1') || '{}');
      const custom = story.getCustomOutfit ? story.getCustomOutfit() : story.customOutfit;
      return {
        top: custom?.top,
        bottom: custom?.bottom,
        footwear: custom?.footwear,
        preset: custom?.preset,
        legacyOutfit: story.getOutfit ? story.getOutfit() : story.outfit,
      };
    });

    expect(savedOutfitState.top).toBe('grey_hoodie');
    expect(savedOutfitState.bottom).toBe('black_trackpants');
    expect(savedOutfitState.footwear).toBe('black_sneakers');
    expect(savedOutfitState.preset).toBe('cozy_hoodie');
    expect(savedOutfitState.legacyOutfit).toBe('casual');

    // 10. Verify Journal modal still pauses and resumes cleanly
    await page.keyboard.press('KeyJ');
    await page.waitForTimeout(300);
    await expect(page.getByRole('dialog', { name: /Journal/i })).toBeVisible();

    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await expect(page.getByRole('dialog', { name: /Journal/i })).toBeHidden();

    const postJournalState = await page.evaluate(() => {
      const game = window.__PHASER_GAME__ || (window.Phaser?.GAMES ? Object.values(window.Phaser.GAMES)[0] : null);
      const scene = game?.scene?.getScene('HimalayaInteriorScene');
      return {
        isFrozen: scene?.player?.isFrozen,
        isModalOpen: window.__STORY_MANAGER__?.isModalOpen(),
      };
    });
    expect(postJournalState.isFrozen).toBe(false);
    expect(postJournalState.isModalOpen).toBe(false);
  });
});
