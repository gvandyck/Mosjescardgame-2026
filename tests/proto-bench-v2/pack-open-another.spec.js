// Coert's playtest (7 Dec 2026, handoff section 1): "Open another" showed while the cards were still face down.
// While any card is face down the only button is Reveal all; the haul buttons come once every card is flipped.
// The ‹ back arrow always works. Spec: docs/design/styleguide/components/PackOpening on design/card-face-final.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function open(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.packs = { 'obby-crew': 2 }; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
  });
  await page.goto(URL + '#packs');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('packs');
  // Five plain cards: no build-up or celebration in the way.
  await page.evaluate(() => { window.MosjesStore.roll = () => ['energy-physical', 'energy-digital', 'kan-het', 'rebouleh', 'energy-physical'].map((id) => ({ id, finish: 'normal' })); });
  await page.locator('#screen [data-do=rip]').click();
  await expect.poll(() => step(page)).toBe('reveal');
  return errors;
}
const step = (page) => page.locator('#screen').getAttribute('data-step');
const buttons = (page) => page.locator('#screen .reveal-act button').allTextContents();
const onlyRevealAll = async (page) => expect(await buttons(page)).toEqual(['Reveal all']);
const haul = async (page) => {
  await expect(page.locator('#screen .haul-act [data-do=collection]')).toBeVisible();
  await expect(page.locator('#screen .haul-act [data-do=again]')).toContainText('Open another');
  await expect(page.locator('#screen [data-do=all]')).toHaveCount(0);
};

test('tapping the cards one by one: only Reveal all until the last one is up', async ({ page }) => {
  const errors = await open(page);
  await onlyRevealAll(page);
  if (SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: SHOTS + '/pack-face-down.png' }); }
  for (let i = 0; i < 4; i++) {
    await page.locator('#screen .rcard').nth(i).click();
    await expect(page.locator('#screen .rcard.up')).toHaveCount(i + 1);
    await onlyRevealAll(page);
  }
  await page.locator('#screen .rcard').nth(4).click();
  await haul(page);
  if (SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: SHOTS + '/pack-haul.png' }); }
  expect(errors).toEqual([]);
});

test('Reveal all: the haul buttons come after the cards have flipped one after another, not before', async ({ page }) => {
  const errors = await open(page);
  // Seen in the page itself, at the moment of every change: how many cards were up when "Open another" was there.
  await page.evaluate(() => {
    window.__early = [];
    new MutationObserver(() => {
      const up = document.querySelectorAll('#screen .rcard.up').length;
      if (up < 5 && document.querySelector('#screen [data-do=again], #screen [data-do=collection]')) window.__early.push(up);
    }).observe(document.getElementById('screen'), { subtree: true, childList: true, attributes: true });
  });
  await page.locator('#screen [data-do=all]').click();
  await onlyRevealAll(page);   // the stagger has only just started
  await haul(page);
  await expect(page.locator('#screen .rcard.up')).toHaveCount(5);
  expect(await page.evaluate(() => window.__early)).toEqual([]);
  expect(errors).toEqual([]);
});

test('the ‹ back arrow works while the cards are face down', async ({ page }) => {
  const errors = await open(page);
  await page.locator('#screen .open-hd .app-back').click();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('store');
  expect(errors).toEqual([]);
});
