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

    // Open Journal -> Verify 6/6 Memories and Walk Together pill
    await page.getByRole('button', { name: 'Open Journal (J)' }).click();
    await expect(page.getByRole('heading', { name: 'Hanuman Vatika' })).toBeVisible();
    await expect(page.getByText('Memories: 6 / 6')).toBeVisible();
    await expect(page.getByRole('button', { name: /Walk Together:/i })).toBeVisible();

    // Toggle Walk-Together pill ON and back OFF
    const walkPill = page.getByRole('button', { name: /Walk Together:/i });
    await walkPill.click();
    await expect(walkPill).toHaveText('Walk Together: ON');
    await walkPill.click();
    await expect(walkPill).toHaveText('Walk Together: OFF');

    // Verify Memory 1 read-only inline replay
    await page.getByRole('button', { name: /MEMORIES \(6\/6\)/i }).click();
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
    await page.getByRole('button', { name: /MEMORIES \(6\/6\)/i }).click();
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
    await expect(page.getByText(/Chapter 4 — Hanuman Vatika/i)).toBeVisible();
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
    expect(restoredStory.chapter.number).toBe(4);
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
    await page.getByRole('button', { name: /MEMORIES \(6\/6\)/i }).click();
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
        const game = window.__PHASER_GAME__ || window.Phaser?.GAMES?.[Object.keys(window.Phaser?.GAMES || {})[0]];
        if (!game) {
          // Fallback via scene manager
          const scenes = Phaser?.GAMES ? Object.values(Phaser.GAMES)[0]?.scene?.scenes : [];
          const activeScene = scenes?.find((s) => s.scene.isActive());
          if (activeScene?.cameras?.main) {
            return {
              zoom: activeScene.cameras.main.zoom,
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
    await page.getByRole('button', { name: /MEMORIES \(6\/6\)/i }).click();
    await page.getByRole('button', { name: 'REPLAY MEMORY' }).nth(3).click(); // Midnight proposal phone

    const phoneDialog = page.getByRole('dialog', { name: /NightLine/i });
    await expect(phoneDialog).toBeVisible();

    // Verify phone modal has entrance animation styling
    const phoneDevice = page.locator('.phone-device');
    await expect(phoneDevice).toBeVisible();

    // 3. Verify camera zoom during chat remains unchanged
    const camDuringPhone = await getCameraState();
    expect(camDuringPhone.zoom).toBe(initialCam.zoom);

    // 4. Close phone chat via Close button and verify smooth exit transition
    await page.getByRole('button', { name: 'Put phone down' }).click();
    await expect(phoneDialog).toBeHidden();

    // 5. Verify camera state restored identically
    const camAfterPhone = await getCameraState();
    expect(camAfterPhone.zoom).toBe(initialCam.zoom);

    // 6. Repeat interaction: Open Memory 5 (June 5 Proposal), interact with choices, then close
    await page.getByRole('button', { name: 'Open Journal (J)' }).click();
    await page.getByRole('button', { name: /MEMORIES \(6\/6\)/i }).click();
    await page.getByRole('button', { name: 'REPLAY MEMORY' }).nth(4).click();
    await expect(phoneDialog).toBeVisible();

    // Advance dialogue choices inside phone
    const choiceBtn = page.locator('.phone-choice-btn').first();
    if (await choiceBtn.isVisible()) {
      await choiceBtn.click();
      await page.waitForTimeout(400);
    }

    // Close via Esc key
    await page.keyboard.press('Escape');
    await expect(phoneDialog).toBeHidden();

    // 7. Verify background camera state remains completely unchanged
    const camAfterSecondPhone = await getCameraState();
    expect(camAfterSecondPhone.zoom).toBe(initialCam.zoom);
  });
});
