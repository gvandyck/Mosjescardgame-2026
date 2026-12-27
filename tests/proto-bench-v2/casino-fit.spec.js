// The ObbyCasino on a low screen (Gandalf, 27 Dec 2026, a TV at 150%): no game slides under the bottom bar or the top bar.
import { test, expect } from '@playwright/test';
const URL = '/prototypes/bench-v2/index.html?local';
const GAMES = ['reels', 'knockout', 'tumble', 'schuif', 'roulette', 'blackjack', 'hoger', 'punto', 'stud'];
const SIZES = [[1920, 1080], [1536, 730], [1366, 640], [1280, 585], [1280, 520], [390, 844], [360, 620]];
test('every game fits between the top bar and the bottom bar', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 585 } });
  await page.clock.install({ time: new Date('2026-12-27T21:20:00+01:00') });
  await page.goto(URL); await page.evaluate(() => { MosjesSave.reset(); localStorage.clear(); MosjesSave.create('Speler'); MosjesCollection.giveStarter('sterke-jongens'); });
  await page.goto(URL + '#casino'); await page.reload(); const f = page.frameLocator('#casino'); await f.locator('.tile').first().waitFor();
  const bad = [];
  for (const g of GAMES) {
    await page.evaluate((x) => Shell.go('casino/' + x), g); await f.locator('#stage.in-' + g).waitFor();
    for (const played of [false, true]) {
      if (played) { if (!['blackjack', 'hoger', 'stud', 'knockout'].includes(g)) continue; await f.locator('#go').click(); await expect(f.locator('#go')).not.toHaveText(/^(Deal|Fight)/, { timeout: 15000 }); await page.waitForTimeout(600); }
      for (const [width, height] of SIZES) {
        await page.setViewportSize({ width, height }); await page.waitForTimeout(120);
        const over = await f.locator('#stage').evaluate((s) => {
          const box = s.getBoundingClientRect(); let top = 0, bottom = 0, who = '';
          s.querySelectorAll('.pc, .count, .note, .amount, .guess, .zone, .board, .pay1, .studpays, .aside, .side1, .tumble, .reels, .fighter span, .story, .hp, .threat, .btn').forEach((e) => {
            const r = e.getBoundingClientRect(); if (!r.height || getComputedStyle(e).visibility === 'hidden' || (!e.textContent && e.matches('.note, .amount'))) return;
            if (box.top - r.top > top) { top = box.top - r.top; who = e.className; } if (r.bottom - box.bottom > bottom) { bottom = r.bottom - box.bottom; who = e.className; }
          });
          return [Math.round(top), Math.round(bottom), who];
        });
        if (over[0] > 6 || over[1] > 6) bad.push([g + (played ? ' (playing)' : ''), width + 'x' + height, ...over].join(' '));
        if (process.env.SHOT && height === 585) await page.screenshot({ path: process.env.SHOT + '-' + g + (played ? '2' : '') + '.png' });
      }
    }
  }
  expect(bad).toEqual([]);
});
