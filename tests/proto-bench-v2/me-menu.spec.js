// Bench v2: your menu, the only place for settings (Gandalf, 25 Dec 2026, picked from the mockups: "perfect. build!").
// Your picture opens it on every screen and in a battle: My profile, the friends who are online (Challenge / Visit), one
// Settings row (Game, Battle, Cards, Showcase) and Sign out apart. Filters and sorting stay on their pages.
// Run: BENCH_PORT=5597 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs me-menu
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 412, height: 820 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const SHOTS = process.env.SHOT_DIR;

async function seed(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 1000 }));
    S.changeMe((p) => {
      window.MOSJES_DECK.cards.slice(0, 12).forEach((c) => { for (let i = 0; i < 3; i++) window.MosjesCopies.add(p, c.id, 'normal'); });
      p.slabs = window.MOSJES_DECK.cards.slice(0, 4).map((c, i) => ({ id: 's' + i, cardId: c.id, grade: 7 + i % 3, finish: 'normal', cert: i + 1, at: 0 }));
    });
    ['theme', 'sound', 'anim', 'popups', 'botSpeed', 'autoSpeed'].forEach((k) => localStorage.removeItem('mosjes.bench.' + k));
  });
  return errors;
}
const go = async (page, route) => { await page.goto(URL + '#' + route); await page.reload(); };
const chip = (page) => page.locator('[data-me-menu]:visible');
const menu = (page) => page.locator('#me-menu');
const tab = (page, name) => menu(page).locator('.me-tabs').getByRole('button', { name, exact: true });
const settings = async (page, name) => {
  if (!(await menu(page).count())) await chip(page).click();
  if (await menu(page).locator('[data-me=settings]').count()) await menu(page).locator('[data-me=settings]').click();
  if (name) await tab(page, name).click();
};
const sure = (page) => page.getByRole('dialog', { name: /^Challenge / });   // "you sure?" (Gandalf, 29 Dec)
const yes = async (page) => { await page.waitForTimeout(600); await sure(page).getByRole('button', { name: 'Challenge' }).click(); await page.waitForTimeout(600); };   // half a second before and after, clicks do nothing
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '.png' }); };
/* Nothing cut, nothing outside the window, every button big enough. */
const fits = (page) => page.evaluate(() => {
  const m = document.getElementById('me-menu'), r = m.getBoundingClientRect();
  const small = [...m.querySelectorAll('button, a')].filter((b) => { const q = b.getBoundingClientRect(); return q.height < 40 || q.width < 40; }).map((b) => b.textContent);
  return { left: r.left >= 0, right: r.right <= innerWidth, bottom: r.bottom <= innerHeight, wide: m.scrollWidth <= m.clientWidth, small };
});
const OK = { left: true, right: true, bottom: true, wide: true, small: [] };

/* The database, faked: two friends of whom one is online, and one who left an hour ago. */
const friends = (page) => page.evaluate(() => {
  window.sent = []; window.cancelled = [];
  let games = [], tell = () => {};
  window.setGames = (list) => { games = list; tell(games); };
  Object.assign(window.MosjesLiveStore, { ready: () => true, uid: () => 'me', beat: async () => {}, mine: (cb) => { tell = cb; cb(games); return () => {}; },
    cancel: async (id) => { window.cancelled.push(id); if (window.refuse) throw new Error('refused'); window.setGames(games.filter((m) => m.id !== id)); }, cancelled: (id) => window.cancelled.includes(id),
    watchOnline: (cb) => { window.setOnline = cb; cb({ west: { at: Date.now() }, coert: { at: Date.now() }, was: { at: Date.now() - 3600000 } }); return () => { window.stopped = true; }; } });
  window.MosjesShare.watchList = (cb) => { cb([{ key: 'west', name: 'W3st' }, { key: 'coert', name: 'Coert' }, { key: 'was', name: 'Wastum' }]); return () => {}; };
  window.MosjesLiveActions.invite = async (f) => { window.sent.push(f); const id = 'm' + window.sent.length;
    window.setGames(games.concat({ id, status: 'open', players: ['me', f.uid], host: { name: 'Gandalf' }, toName: f.name, moves: [] })); return id; };
  document.body.dataset.route = document.body.dataset.route;   // signed in now: the match list starts
});

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('the menu: my profile, friends, one Settings row, Sign out; Esc and a click outside close it', async ({ page }) => {
      const errors = await seed(page);
      await go(page, 'dashboard');
      await expect(chip(page)).toHaveCount(1);
      await expect(chip(page)).toHaveAttribute('aria-expanded', 'false');
      await chip(page).click();
      await expect(chip(page)).toHaveAttribute('aria-expanded', 'true');
      await expect(menu(page).locator('a, button')).toHaveText([/Gandalf\s*My profile/, 'Friends', 'Nice or Ice', 'Settings', 'Switch player']);
      await expect(menu(page).locator('a').first()).toBeFocused();
      await expect(menu(page).locator('.me-set')).toHaveCount(0);   // settings are one step further
      expect(await fits(page)).toEqual(OK);
      await page.keyboard.press('Escape');
      await expect(menu(page)).toHaveCount(0);
      await expect(chip(page)).toHaveAttribute('aria-expanded', 'false');
      await expect(chip(page)).toBeFocused();
      await chip(page).click();
      await page.evaluate(() => document.body.dispatchEvent(new MouseEvent('click', { bubbles: true })));
      await expect(menu(page)).toHaveCount(0);
      await chip(page).click();
      await menu(page).getByRole('link', { name: 'My profile' }).click();
      await expect(page).toHaveURL(/#profile$/);
      await expect(menu(page)).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('friends who are online, by name; one click opens Challenge and Visit', async ({ page }) => {
      const errors = await seed(page);
      await go(page, 'dashboard');
      await friends(page);
      await chip(page).click();
      const rows = menu(page).locator('[data-me-friend]');
      await expect(rows).toHaveCount(2);
      await expect(rows.locator('.me-name')).toHaveText(['Coert', 'W3st']);
      await expect(menu(page)).toContainText('2 online');
      await expect(menu(page).getByRole('button', { name: 'Challenge' })).toHaveCount(0);
      await rows.nth(1).click();
      await expect(menu(page).locator('.me-duo button')).toHaveText(['Visit', 'Challenge']);
      expect(await fits(page)).toEqual(OK);
      await shot(page, 'menu-friend-' + name);
      /* Somebody else goes offline: W3st stays open. */
      await page.evaluate(() => window.setOnline({ west: { at: Date.now() } }));
      await expect(rows.locator('.me-name')).toHaveText(['W3st']);
      await menu(page).getByRole('button', { name: 'Challenge' }).click();
      await yes(page);
      await expect(menu(page).locator('.me-duo button')).toHaveText(['Visit', 'Cancel']);
      expect(await page.evaluate(() => window.sent)).toEqual([{ uid: 'west', name: 'W3st' }]);
      await menu(page).getByRole('button', { name: 'Visit' }).click();
      await expect(page).toHaveURL(/#friend-profile$/);
      await expect(menu(page)).toHaveCount(0);
      expect(await page.evaluate(() => window.stopped)).toBe(true);   // nothing keeps listening once the menu is closed
      expect(errors).toEqual([]);
    });

    test('Challenge and Cancel are one button (Gandalf, 26 Dec: "cancel from here by clicking the same button")', async ({ page }) => {
      const errors = await seed(page);
      await go(page, 'dashboard');
      await friends(page);
      await chip(page).click();
      await menu(page).locator('[data-me-friend=coert]').click();
      const duo = menu(page).locator('.me-duo button'), fight = duo.nth(1);
      await fight.click();
      await yes(page);
      await expect(duo).toHaveText(['Visit', 'Cancel']);
      expect(await page.evaluate(() => [window.sent.length, window.cancelled])).toEqual([1, []]);
      expect(await fits(page)).toEqual(OK);
      await shot(page, 'menu-cancel-' + name);
      /* Still there when you open the menu again. */
      await page.keyboard.press('Escape');
      await chip(page).click();
      await menu(page).locator('[data-me-friend=coert]').click();
      await expect(fight).toHaveText('Cancel');
      await page.waitForTimeout(600);
      await fight.click();
      await expect(fight).toHaveText('Challenge');
      await expect(fight).toBeFocused();
      expect(await page.evaluate(() => window.cancelled)).toEqual(['m1']);
      await page.waitForTimeout(600);
      await fight.click();   // and you can ask again
      await yes(page);
      await expect(fight).toHaveText('Cancel');
      /* The database says no: it says so, and the challenge is still open. */
      await page.waitForTimeout(600);
      await page.evaluate(() => { window.refuse = true; });
      await fight.click();
      await expect(page.locator('body')).toContainText('That did not work.');
      await expect(fight).toHaveText('Cancel');
      /* They say no, then they ask you: the button follows by itself. */
      await page.evaluate(() => window.setGames([]));
      await expect(fight).toHaveText('Challenge');
      await page.evaluate(() => { localStorage.setItem('mosjes.benchv2.live.seen', '["x1"]'); window.setGames([{ id: 'x1', status: 'open', players: ['coert', 'me'], host: { name: 'Coert' }, moves: [] }]); });
      await expect(fight).toHaveText('Play');
      expect(errors).toEqual([]);
    });

    test('Challenge asks first; a misclick or a double click sends nothing (Gandalf, 29 Dec: "add a you sure")', async ({ page }) => {
      const errors = await seed(page);
      await go(page, 'dashboard');
      await friends(page);
      await chip(page).click();
      await menu(page).locator('[data-me-friend=coert]').click();
      const fight = menu(page).locator('[data-me-fight]'), sent = () => page.evaluate(() => window.sent.length);
      await fight.dblclick();
      await expect(sure(page).locator('h3')).toHaveText('Challenge Coert?');
      expect(await sent()).toBe(0);
      const box = await sure(page).getByRole('button', { name: 'Challenge' }).boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(40);
      await shot(page, 'challenge-sure-' + name);
      await page.waitForTimeout(600);
      /* Three ways to say no; you are back in the menu, at the same friend. */
      const no = [() => sure(page).getByRole('button', { name: 'Cancel' }).click(), () => page.keyboard.press('Escape'), () => page.mouse.click(8, viewport.height - 8)];
      for (const say of no) {
        if (!(await sure(page).count())) await fight.click();
        await page.waitForTimeout(600);
        await say();
        await expect(sure(page)).toHaveCount(0);
        await expect(fight).toHaveText('Challenge');
      }
      expect(await page.evaluate(() => String(getSelection()))).toBe('');
      expect(await sent()).toBe(0);
      /* Yes sends one, also with a double click, and does not take it back. */
      await fight.click();
      await page.waitForTimeout(600);
      await sure(page).getByRole('button', { name: 'Challenge' }).dblclick();
      await expect(fight).toHaveText('Cancel');
      expect(await page.evaluate(() => [window.sent.length, window.cancelled])).toEqual([1, []]);
      expect(errors).toEqual([]);
    });

    test('they challenge you while it asks: yes starts that game, no second challenge', async ({ page }) => {
      const errors = await seed(page);
      await go(page, 'dashboard');
      await friends(page);
      await page.evaluate(() => { localStorage.setItem('mosjes.benchv2.live.seen', '["x1"]'); window.MosjesLiveActions.join = async (m) => { window.joined = m.id; return true; }; });
      await chip(page).click();
      await menu(page).locator('[data-me-friend=coert]').click();
      await menu(page).locator('[data-me-fight]').click();
      await expect(sure(page)).toBeVisible();
      await page.evaluate(() => window.setGames([{ id: 'x1', status: 'open', players: ['coert', 'me'], host: { name: 'Coert' }, moves: [] }]));
      await yes(page);
      await expect.poll(() => page.evaluate(() => window.joined)).toBe('x1');
      expect(await page.evaluate(() => window.sent)).toEqual([]);
      expect(errors).toEqual([]);
    });

    test('Settings: four parts, opens on the part of this page, saved and applied at once', async ({ page }) => {
      const errors = await seed(page);
      await go(page, 'dashboard');
      await settings(page);
      await expect(menu(page).locator('.me-tabs button')).toHaveText(['Game', 'Battle', 'Cards', 'Showcase']);
      await expect(tab(page, 'Game')).toHaveAttribute('aria-pressed', 'true');
      await expect(menu(page).locator('.me-set > span')).toHaveText(['Animations', 'Look', 'Sound']);
      await shot(page, 'menu-game-' + name);
      expect(await fits(page)).toEqual(OK);
      await menu(page).locator('[data-do=anim][data-v=fast]').click();
      await menu(page).locator('[data-do=theme][data-v=light]').click();
      await menu(page).getByRole('switch', { name: 'Sound' }).click();
      await expect(menu(page).getByRole('switch', { name: 'Sound' })).toHaveAttribute('aria-checked', 'false');
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      await shot(page, 'menu-light-' + name);
      await tab(page, 'Battle').click();
      await expect(menu(page).locator('.me-set > span')).toHaveText(['Pop-ups', 'Bot vs Bot speed', 'Card draw speed', 'Dice speed']);
      await expect(menu(page).locator('.me-acts button')).toHaveText(['How to play']);
      expect(await fits(page)).toEqual(OK);
      await menu(page).locator('[data-do=popups][data-v=auto]').click();
      await menu(page).locator('[data-do=speed][data-v=slow]').click();
      await menu(page).locator('[data-do=drawspeed][data-v=fast]').click();
      await menu(page).locator('[data-do=dicespeed][data-v=slow]').click();
      await tab(page, 'Cards').click();
      await expect(menu(page).locator('[data-do=autospeed]')).toHaveText(['1x', '1.25x', '1.5x']);   // the rest comes with levels
      await menu(page).locator('[data-do=autospeed]', { hasText: '1.25x' }).click();
      expect(await fits(page)).toEqual(OK);
      await page.reload();
      expect(await page.evaluate(() => [UI.animSetting(), MosjesTheme.setting(), MosjesSfx.setting(), UI.popWait(), UI.st.speed, UI.drawSpeed(), UI.diceSpeed(), MosjesAutoSpeed.chosen()]))
        .toEqual(['fast', 'light', 'off', 'auto', 'slow', 'fast', 'slow', '1.25x']);
      /* Back goes to the menu, and the page you are on decides which part opens. */
      await settings(page);
      await menu(page).getByRole('button', { name: 'Back to the menu' }).click();
      await expect(menu(page).locator('[data-me=settings]')).toBeFocused();
      for (const [route, part] of [['collection', 'Cards'], ['profile', 'Showcase']]) {
        await go(page, route);
        await settings(page);
        await expect(tab(page, part)).toHaveAttribute('aria-pressed', 'true');
      }
      expect(errors).toEqual([]);
    });

    test('Collection: filters and sorting stay, selling starts from the page or the menu, from any page', async ({ page }) => {
      const errors = await seed(page);
      await go(page, 'collection');
      await expect(page.locator('#screen [data-filter]').first()).toBeVisible();
      await expect(page.locator('#screen [data-sort]').first()).toBeVisible();
      await expect(page.locator('#screen .coll-tools').getByRole('button', { name: /^Sell/ })).toHaveText(['Sell cards', 'Sell bulk']);   // back on the page (Gandalf, 25 Dec), and in the menu
      await settings(page);
      await shot(page, 'menu-cards-' + name);
      await menu(page).getByRole('button', { name: 'Sell cards' }).click();
      await expect(menu(page)).toHaveCount(0);
      await expect(page.locator('.sell-bar')).toBeVisible();
      await go(page, 'dashboard');
      await settings(page, 'Cards');
      await menu(page).getByRole('button', { name: 'Sell bulk' }).click();
      await expect(page).toHaveURL(/#collection$/);
      await expect(page.locator('.bulk-pop')).toBeVisible();
      expect(errors).toEqual([]);
    });

    test('Profile: a small Edit at your showcase opens Choose slabs (Gandalf, 26 Dec)', async ({ page }) => {
      const errors = await seed(page);
      await go(page, 'profile');
      const edit = page.locator('#screen .pf-show-hd').getByRole('button', { name: 'Edit showcase' });
      await expect(edit).toHaveText('Edit');
      await expect(edit).toHaveCount(1);
      const e = await edit.boundingBox(), b = await page.locator('#screen .sc-buy').boundingBox(), t = await page.locator('#screen .pf-show-hd > small').boundingBox();
      expect(e.height).toBeCloseTo(b.height, 0);   // "resize to match height" (Gandalf, 26 Dec)
      const mid = (x) => x.y + x.height / 2;
      if (name === 'phone') { expect(Math.abs(mid(e) - mid(t))).toBeLessThan(3); expect(b.y).toBeGreaterThanOrEqual(e.y + e.height); }
      else { expect(Math.abs(mid(e) - mid(b))).toBeLessThan(3); expect(e.x + e.width).toBeLessThanOrEqual(b.x); }
      await shot(page, 'edit-' + name);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await edit.click();
      await expect(page.locator('#screen .sc-pick')).toBeVisible();
      await page.locator('#screen [data-pf=done]').click();
      await expect(edit).toBeVisible();
      expect(errors).toEqual([]);
    });

    test('Profile: All trophies and Looks are in the menu, not on the page; Choose slabs is there too', async ({ page }) => {
      const errors = await seed(page);
      await go(page, 'profile');
      await expect(page.locator('.pf-show-hd')).toBeVisible();
      await expect(page.locator('#screen').getByRole('button', { name: /^(All trophies|Choose slabs)$/ })).toHaveCount(0);
      await settings(page);
      await shot(page, 'menu-showcase-' + name);
      expect(await fits(page)).toEqual(OK);
      const prices = menu(page).getByRole('switch', { name: 'Friends see my prices' });
      await expect(prices).toHaveAttribute('aria-checked', 'true');
      await prices.click();
      await expect(prices).toHaveAttribute('aria-checked', 'false');
      expect(await page.evaluate(() => MosjesSave.me().stats.hidePrices)).toBe(true);
      await menu(page).getByRole('button', { name: 'Choose slabs' }).click();
      await expect(page.locator('#screen .sc-pick')).toBeVisible();
      await page.locator('#screen [data-pf=done]').click();
      await go(page, 'dashboard');
      await settings(page, 'Showcase');
      await menu(page).getByRole('button', { name: 'Choose slabs' }).click();
      await expect(page).toHaveURL(/#profile$/);
      await expect(page.locator('#screen .sc-pick')).toBeVisible();
      await page.locator('#screen [data-pf=done]').click();
      await settings(page, 'Showcase');
      await menu(page).getByRole('button', { name: 'All trophies' }).click();
      await expect(page.getByRole('dialog')).toContainText('De Gouden Mos');
      expect(errors).toEqual([]);
    });

    test('in a battle: your picture opens the same menu, the bot waits, Leave battle goes Home', async ({ page }) => {
      const errors = await seed(page);
      await page.evaluate(() => { window.__bench.start('me-1', 'watch'); window.UI.clearPopups(); window.UI.closeSheet(); window.UI.render(); });
      await expect(page.locator('#app')).toBeVisible();
      await expect(page.locator('#app [data-me-menu] .av')).toBeVisible();
      await chip(page).click();
      await expect(menu(page).getByRole('button', { name: 'Leave battle' })).toBeVisible();
      expect(await fits(page)).toEqual(OK);
      await shot(page, 'menu-battle-' + name);
      const n = await page.evaluate(() => window.__bench.st.actions.length);
      await page.waitForTimeout(1500);
      expect(await page.evaluate(() => window.__bench.st.actions.length)).toBe(n);
      await settings(page);
      await expect(tab(page, 'Battle')).toHaveAttribute('aria-pressed', 'true');
      await expect(menu(page).locator('.me-acts button')).toHaveText(['How to play', 'Battle log', 'More']);
      await shot(page, 'menu-battle-settings-' + name);
      await menu(page).locator('[data-do=speed][data-v=fast]').click();
      await menu(page).locator('[data-do=popups][data-v=auto]').click();
      await page.keyboard.press('Escape');
      await expect.poll(() => page.evaluate(() => window.__bench.st.actions.length), { timeout: 20000 }).toBeGreaterThan(n + 1);   // and plays on
      await page.evaluate(() => { window.UI.clearPopups(); window.UI.closeSheet(); });
      await settings(page);
      await menu(page).getByRole('button', { name: 'More' }).click();
      await expect(page.locator('#layer [data-do=newGame]')).toBeVisible();
      await page.locator('#layer [data-do=close]').click();
      await page.evaluate(() => { window.UI.clearPopups(); window.UI.closeSheet(); });
      /* Something that leaves the battle asks first. */
      await chip(page).click();
      await menu(page).getByRole('link', { name: 'My profile' }).click();
      await expect(page.locator('#layer')).toContainText('Leave this game?');
      await page.locator('#layer [data-do=stay]').click();
      expect(await page.evaluate(() => document.body.dataset.route)).toBe('game');
      await page.evaluate(() => { window.UI.clearPopups(); window.UI.closeSheet(); });
      await chip(page).click();
      await menu(page).getByRole('button', { name: 'Leave battle' }).click();
      await expect.poll(() => page.evaluate(() => document.body.dataset.route)).toBe('dashboard');
      expect(errors).toEqual([]);
    });
  });
}

test('phone: your picture is on every main screen; a page inside a section keeps its back button', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = await seed(page);
  for (const route of ['dashboard', 'deck', 'collection', 'store', 'slabs', 'market', 'profile', 'friends']) {
    await go(page, route);
    await expect(chip(page), route).toHaveCount(1);
    await expect(page.locator('#screen .app-back')).toHaveCount(0);
  }
  await go(page, 'slabs-grade');
  await expect(page.locator('#screen .app-back')).toBeVisible();
  expect(errors).toEqual([]);
});

test('reduced motion: the Animations setting says why it stays off', async ({ page }) => {
  await seed(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await go(page, 'dashboard');
  await settings(page);
  await expect(menu(page).locator('.me-set p')).toHaveText('Stays off: your device asks for reduced motion.');
});
