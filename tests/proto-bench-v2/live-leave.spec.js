// Bench v2 "Your games" (Gandalf, 2 Jan 2027: "should be able to leave from here"): a running friend match can be left from
// the list, without opening it. It is the same as Give up in the match, and asks first.
// The database is a stand-in here; the real rules for giving up: cloud/live-rules.cloud.mjs.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs live-leave.spec.js
import { test, expect } from '@playwright/test';
import { login } from './fx-helpers.js';

const VIEWS = [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 390, height: 844 }]];
const shot = (page, name) => (process.env.SHOT_DIR ? page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '.png' }) : null);

/* Your games: two that run (turn 1 as guest, turn 10 as host), one not started, one waiting for them, one invite, one won. */
const open = async (page) => {
  await page.evaluate(() => {
    const S = window.MosjesLiveStore, side = (name) => ({ name, cards: {}, finishes: {}, look: {} });
    const match = (id, seat, name, o) => Object.assign({ id, players: seat ? ['foe', 'me'] : ['me', 'foe'], host: side(seat ? name : 'Gandalf'), guest: side(seat ? 'Gandalf' : name),
      status: 'playing', moves: [{ p: 0, a: '{}', v: 'x' }], turnOf: seat, turn: 1, winner: null, end: '', joinedAt: 1798855000000, updatedAt: 1798855000000 }, o);
    window.list = [match('early', 1, 'Tuk', { updatedAt: 1798855000009 }), match('late', 0, 'Coert', { turn: 10 }), match('fresh', 0, 'W3st', { moves: [], turnOf: -1, turn: 0 }),
      match('theirs', 0, 'Wastum', { turnOf: 1, turn: 7 }), match('asked', 0, 'Aad', { status: 'open', guest: null, toName: 'Aad', moves: [] }),
      match('won', 0, 'Tuk', { status: 'done', winner: 0, end: 'ko', updatedAt: 1 })];
    window.left = []; window.tell = [];
    Object.assign(S, { ready: () => true, uid: () => 'me', beat: async () => {}, watchOnline: () => () => {},
      mine: (cb) => { window.tell.push(cb); cb(window.list); return () => {}; },
      giveUp: async (id, seat) => {
        window.left.push([id, seat]);
        if (window.refuse) throw new Error('refused');
        window.list = window.list.map((m) => (m.id === id ? Object.assign({}, m, { status: 'done', end: 'giveup', winner: 1 - seat, turnOf: -1 }) : m));
        window.tell.forEach((cb) => cb(window.list));
      } });
    window.MosjesShare.watchList = (cb) => { cb([]); return () => {}; };
    window.Shell.go('play');
  });
  await expect(page.locator('.live-row[data-id=early]')).toBeVisible();
};
const row = (page, id) => page.locator('.live-row[data-id=' + id + ']');
const leave = (page, id) => row(page, id).getByRole('button', { name: 'Leave' });
const history = (page) => page.getByRole('button', { name: 'History' });
const box = (page) => page.locator('.mk-confirm');

for (const [view, viewport] of VIEWS) {
  test.describe(view, () => {
    test.use({ viewport });

    test('every running game has Leave, the others do not', async ({ page }) => {
      const errors = await login(page, 'Gandalf');
      await open(page);
      for (const id of ['early', 'late', 'fresh', 'theirs']) await expect(leave(page, id)).toBeVisible();
      await history(page).click();
      for (const id of ['asked', 'won']) {
        await expect(row(page, id)).toBeVisible();
        await expect(leave(page, id)).toHaveCount(0);
      }
      const sizes = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth <= innerWidth,
        small: [...document.querySelectorAll('.live-row button')].filter((b) => b.getBoundingClientRect().height < 44).length,
        twoLines: [...document.querySelectorAll('.live-row .live-line')].filter((l) => l.getBoundingClientRect().height > 60).length }));
      expect(sizes).toEqual({ wide: true, small: 0, twoLines: 0 });
      await history(page).click();
      await row(page, 'early').scrollIntoViewIfNeeded();
      await shot(page, view + '-list');
      expect(errors).toEqual([]);
    });

    test('Leave asks first: Keep playing changes nothing, Leave hands them the win', async ({ page }) => {
      const errors = await login(page, 'Gandalf');
      await open(page);
      await leave(page, 'late').click();
      await expect(box(page)).toContainText('Leave this game?');
      await expect(box(page)).toContainText('Coert wins');
      await expect(box(page).getByRole('button', { name: 'Keep playing' })).toBeFocused();
      await shot(page, view + '-sure');
      await box(page).getByRole('button', { name: 'Keep playing' }).click();
      expect(await page.evaluate(() => window.left)).toEqual([]);
      await leave(page, 'late').click();
      await box(page).getByRole('button', { name: 'Leave' }).click();
      await expect(row(page, 'late')).toHaveCount(0);   // it moved to History
      await history(page).click();
      await expect(row(page, 'late')).toHaveAttribute('data-kind', 'lost');
      await expect(row(page, 'early')).toHaveAttribute('data-kind', 'yours');   // only that one
      expect(await page.evaluate(() => window.left)).toEqual([['late', 0]]);
      await expect(page).toHaveURL(/#play$/);
      expect(errors).toEqual([]);
    });

    test('before turn 6 it says that nothing counts; you can be the second player', async ({ page }) => {
      await login(page, 'Gandalf');
      await open(page);
      await leave(page, 'early').click();
      await expect(box(page)).toContainText('nothing counts');
      await box(page).getByRole('button', { name: 'Leave' }).click();
      await history(page).click();
      await expect(row(page, 'early')).toHaveAttribute('data-kind', 'lost');
      expect(await page.evaluate(() => window.left)).toEqual([['early', 1]]);
    });

    /* Gandalf, 2 Jan 2027: "make this history and collapsed card. cleaner UI". */
    test('finished games are in History, closed until you click it', async ({ page }) => {
      const errors = await login(page, 'Gandalf');
      await open(page);
      const games = page.locator('.live-box').filter({ has: page.getByRole('heading', { name: 'Your games' }) });
      await expect(games.locator('.live-row')).toHaveCount(5);
      await expect(history(page)).toHaveAttribute('aria-expanded', 'false');
      await expect(row(page, 'won')).toHaveCount(0);
      expect((await history(page).boundingBox()).height).toBeGreaterThanOrEqual(44);
      await history(page).click();
      await expect(history(page)).toHaveAttribute('aria-expanded', 'true');
      await expect(history(page)).toBeFocused();
      await expect(row(page, 'won')).toContainText('You won');
      await expect(games.locator('.live-row')).toHaveCount(5);
      await page.evaluate(() => window.tell.forEach((cb) => cb(window.list)));   // a friend moved: it stays open
      await expect(row(page, 'won')).toBeVisible();
      await history(page).scrollIntoViewIfNeeded();
      await shot(page, view + '-history-open');
      await history(page).click();
      await expect(row(page, 'won')).toHaveCount(0);
      /* Only finished games left: no empty "Your games" card. No games at all: no History. */
      await page.evaluate(() => { window.list = window.list.filter((m) => m.status === 'done'); window.tell.forEach((cb) => cb(window.list)); });
      await expect(games).toHaveCount(0);
      await expect(history(page)).toBeVisible();
      await shot(page, view + '-history-closed');
      await page.evaluate(() => { window.list = []; window.tell.forEach((cb) => cb([])); });
      await expect(games).toContainText('No games yet.');
      await expect(history(page)).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('refused by the database: you are told, and the game stays', async ({ page }) => {
      await login(page, 'Gandalf');
      await open(page);
      await page.evaluate(() => { window.refuse = true; });
      await leave(page, 'late').click();
      await box(page).getByRole('button', { name: 'Leave' }).click();
      await expect(page.locator('body')).toContainText('That did not work. Try again.');
      await expect(row(page, 'late')).toHaveAttribute('data-kind', 'yours');
    });
  });
}
