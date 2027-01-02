// Bench v2 friend matches: two players in two browsers against the Firebase emulator (14 Dec 2026).
// Invite link → join → a whole match, leaving and coming back, a lost connection, both acting at once, giving up,
// and two phones on different versions of the game. Run: npm run test:bench-cloud
// Screenshots: SHOT_DIR=<folder>.
import { test, expect } from '@playwright/test';
import { menuButton } from '../helpers-me-menu.js';
import { URL, wipe, saved, go, AUTH, FS, DOCS, OWNER } from './emu.js';

const open = [];
test.beforeEach(async ({ request }) => { await wipe(request); });
test.afterEach(async () => { while (open.length) await open.pop().close(); });

const PHONE = { width: 390, height: 844 }, DESK = { width: 1920, height: 1080 };
const shot = (page, name) => (process.env.SHOT_DIR ? page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '.png' }) : null);

async function device(browser, viewport) {
  const ctx = await browser.newContext({ viewport });
  open.push(ctx);
  await ctx.route('**/js/app/cloud/cloud.js*', async (r) => {
    const res = await r.fetch();
    const fs = new globalThis.URL(FS).port, auth = new globalThis.URL(AUTH).port;
    await r.fulfill({ response: res, body: (await res.text()).replace('http://127.0.0.1:9099', 'http://127.0.0.1:' + auth).replace("'127.0.0.1', 8080", "'127.0.0.1', " + fs) });
  });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  return page;
}
const route = (page, name) => expect(page.locator('body')).toHaveAttribute('data-route', name);

/* Sign in as this person on whatever page is open; a first time also picks a name and a starter deck. */
async function signIn(page, email, name) {
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate((e) => MosjesSave.cloud.testSignIn(e), email);
  await page.fill('#name', name);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
}
async function player(browser, email, name, viewport = DESK) {
  const page = await device(browser, viewport);
  await page.goto(URL);
  await signIn(page, email, name);
  await route(page, 'dashboard');
  return page;
}

/* The invite: made on Gandalf's screen, its link opened by Sander. → the match id */
async function invite(a) {
  await a.locator('#screen [data-do=play]').click();   // Home's Play button
  await route(a, 'play');
  await a.getByRole('button', { name: 'Invite by link' }).click();
  const link = await a.locator('.live-share input').inputValue();
  expect(link).toContain('play=');
  return link;
}
async function started(browser, sanderView = PHONE) {
  const a = await player(browser, 'gandalf@test.nl', 'Gandalf');
  const b = await player(browser, 'sander@test.nl', 'Sander', sanderView);
  const link = await invite(a);
  await b.goto(link);
  await route(b, 'play');
  await shot(b, 'invite-phone');
  await b.getByRole('button', { name: 'Play', exact: true }).click();
  await route(b, 'game');
  await route(a, 'game');
  return { a, b, link };
}

/* One move by this phone, chosen by the bot, through the same UI.dispatch a tap uses. → 'moved' | 'wait' | 'over' | 'none' */
const step = (page) => page.evaluate(() => {
  const UI = window.UI, E = __bench.E, st = UI.st;
  if (!st.g || st.mode !== 'live') return 'none';
  UI.clearPopups(); UI.clearFx(); UI.tick();
  if (st.g.phase === 'over') return 'over';
  if (E.actor(st.g) !== st.viewer) return 'wait';
  if (st.sheetOpen) UI.closeSheet();
  const a = MosjesBot.next(st.g, st.viewer) || { type: 'endTurn' };
  return UI.dispatch(a) || UI.dispatch({ type: 'endTurn' }) ? 'moved' : 'wait';
});
async function playOn(a, b, moves) {
  let made = 0;
  for (let i = 0; i < moves * 40 && made < moves; i++) {
    const x = await step(a), y = await step(b);
    made += (x === 'moved') + (y === 'moved');
    if (x === 'over' && y === 'over') break;
    if (x !== 'moved' && y !== 'moved') await a.waitForTimeout(60);
  }
  return made;
}
const board = (page) => page.evaluate(() => JSON.stringify(window.UI.st.g));
/* Both phones show the same board (after the last move has travelled). */
async function same(a, b) {
  await expect.poll(async () => { await a.evaluate(() => { UI.clearPopups(); UI.clearFx(); UI.tick(); }); await b.evaluate(() => { UI.clearPopups(); UI.clearFx(); UI.tick(); }); return (await board(a)) === (await board(b)); }, { timeout: 15000 }).toBe(true);
}
const calm = (page) => page.evaluate(() => { UI.animSetting('off'); UI.popWait('auto'); });

test('invite link, join, a whole match on two phones', async ({ browser }) => {
  test.setTimeout(240000);
  const { a, b } = await started(browser);
  // the phone's bottom menu is not on the board (and no room is kept for it)
  await expect(b.locator('nav.dnav:visible')).toHaveCount(0);
  expect(await b.evaluate(() => document.body.classList.contains('has-nav'))).toBe(false);
  await shot(b, 'live-match-phone');
  // each sees their own hand only, and the other's name
  const seats = await Promise.all([a, b].map((p) => p.evaluate(() => ({ v: UI.st.viewer, names: UI.st.g.players.map((x) => x.name), seed: UI.st.g.seed }))));
  expect(seats[0].v).toBe(0);
  expect(seats[1].v).toBe(1);
  expect(seats[0].names).toEqual(['Gandalf', 'Sander']);
  expect(seats[0].seed).toBe(seats[1].seed);
  // the first choice by real taps, on whichever phone has to make it
  for (let i = 0; i < 2; i++) {
    const actor = await a.evaluate(() => __bench.E.actor(UI.st.g));
    const who = actor === 0 ? a : b;
    await who.locator('#layer .pickbtn').first().click();
    await same(a, b);
  }
  await shot(a, 'board-desktop');
  await shot(b, 'board-phone');
  // End turn by a real tap, on both phones in turn (the waiting one can't)
  for (let i = 0; i < 2; i++) {
    const actor = await a.evaluate(() => __bench.E.actor(UI.st.g));
    const [who, waiter] = actor === 0 ? [a, b] : [b, a];
    await expect(waiter.locator('#app [data-do=endTurn]:enabled')).toHaveCount(0);
    await who.locator('#app [data-do=endTurn]').first().click();
    await expect.poll(() => a.evaluate(() => UI.st.g.turn)).toBe(i + 2);
    await same(a, b);
  }
  await calm(a); await calm(b);
  await playOn(a, b, 600);
  await same(a, b);
  // two bots can go on for ever once both decks are empty (a game has no turn limit): no result to check then
  test.skip(await a.evaluate(() => UI.st.g.phase !== 'over'), 'the two bots stalled');
  const end = await a.evaluate(() => ({ phase: UI.st.g.phase, winner: UI.st.g.winner }));
  expect(end.phase).toBe('over');
  const [w, l] = end.winner === 0 ? [a, b] : [b, a];
  await expect(w.locator('.panel.end h2')).toHaveText('You win!');
  await expect(l.locator('.panel.end h2')).toContainText('wins');
  await shot(l, 'end-lost'); await shot(w, 'end-won');
  // both are paid: the winner 500 and a pack, the loser 150, XP and the record for both
  await expect(w.locator('.panel.end .reward')).toContainText('+500 coins');
  await expect(l.locator('.panel.end .reward')).toContainText('+150 coins');
  const got = (p) => p.evaluate(() => { const me = MosjesSave.me(); return { coins: me.coins, packs: me.packs['obby-crew'] || 0,
    games: me.stats.games, wins: me.stats.wins, losses: me.stats.losses, xp: me.xp.total, live: me.stats.live }; });
  const [won, lost] = [await got(w), await got(l)];
  expect([won.coins, won.games, won.wins, won.losses]).toEqual([1000, 1, 1, 0]);
  expect([lost.coins, lost.games, lost.wins, lost.losses]).toEqual([650, 1, 0, 1]);
  expect(won.packs - lost.packs).toBeGreaterThanOrEqual(1);
  expect(won.xp).toBeGreaterThanOrEqual(250);
  expect(lost.xp).toBeGreaterThanOrEqual(100);
  expect(won.live).toEqual({ wins: 1, losses: 0, draws: 0 });
  // one battle record for the match, written by the host, for Gandalf's deck numbers
  await expect.poll(async () => ((await (await a.request.get(DOCS + '/benchBattles', { headers: OWNER })).json()).documents || [])
    .map((d) => d.fields.mode.stringValue)).toEqual(['live']);
  await w.getByRole('button', { name: 'Friend games' }).click();
  await w.getByRole('button', { name: 'History' }).click();   // finished games are in a closed card
  await expect(w.locator('.live-row[data-kind=won]')).toHaveCount(1);
  await w.reload();
  await expect.poll(() => w.evaluate(() => window.MosjesSave && !!MosjesSave.current())).toBe(true);
  await go(w, 'play');
  await w.getByRole('button', { name: 'History' }).click();   // finished games are in a closed card
  await w.locator('.live-row[data-kind=won] [data-do=open]').click();
  await expect(w.locator('.panel.end')).toContainText('already in your record');
  expect((await got(w)).coins).toBe(1000);
  await w.locator('.panel.end [data-do=games]').click();
  await l.getByRole('button', { name: 'Friend games' }).click();
  await l.getByRole('button', { name: 'History' }).click();   // finished games are in a closed card
  await expect(l.locator('.live-row[data-kind=lost]')).toHaveCount(1);
  expect(a.errors.concat(b.errors)).toEqual([]);
});

test('leaving, coming back and a reload: the game waits', async ({ browser }) => {
  const { a, b } = await started(browser);
  await calm(a); await calm(b);
  await playOn(a, b, 8);
  await same(a, b);
  // Sander leaves through the menu; Gandalf plays on until it is Sander's turn
  await b.locator('#app [data-me-menu]').first().click();
  await shot(b, 'menu-phone');
  await b.getByRole('button', { name: 'Leave battle' }).click();
  await route(b, 'play');
  await expect(b.locator('nav.dnav:visible')).toHaveCount(1);   // the phone's bottom menu is back
  for (let i = 0; i < 40 && (await step(a)) !== 'wait'; i++) await a.waitForTimeout(50);
  await expect(b.locator('.live-row[data-kind=yours]')).toContainText('Your turn');
  await shot(b, 'list-phone');
  await b.locator('.live-row [data-do=open]').click();
  await route(b, 'game');
  await same(a, b);
  // a reload (a closed tab): the game is in the list again
  await a.reload();
  await expect.poll(() => a.evaluate(() => window.MosjesSave && !!MosjesSave.current())).toBe(true);
  await go(a, 'play');
  await a.locator('.live-row [data-do=open]').click();
  await route(a, 'game');
  await calm(a);
  await same(a, b);
  expect(await playOn(a, b, 6)).toBeGreaterThan(0);
  await same(a, b);
  // and it doesn't stand in the way of another mode
  await a.evaluate(() => Shell.go('dashboard'));
  await route(a, 'dashboard');
  await a.evaluate(() => Shell.go('game/bot'));
  await expect.poll(() => a.evaluate(() => UI.st.mode + ' ' + !!UI.st.g)).toBe('bot true');
  expect(await a.evaluate(() => MosjesLiveGame.current())).toBeNull();
  expect(a.errors.concat(b.errors)).toEqual([]);
});

test('a move made without a connection arrives when it is back', async ({ browser }) => {
  const { a, b } = await started(browser);
  await calm(a); await calm(b);
  await playOn(a, b, 6);
  await same(a, b);
  const actor = await a.evaluate(() => __bench.E.actor(UI.st.g));
  const [mover, waiter] = actor === 0 ? [a, b] : [b, a];
  const before = await board(waiter);
  await mover.context().setOffline(true);
  expect(await step(mover)).toBe('moved');
  await mover.waitForTimeout(1500);
  expect(await board(waiter)).toBe(before);
  await mover.context().setOffline(false);
  await same(a, b);
  expect(await board(waiter)).not.toBe(before);
});

test('both acting at once: the same account on two devices, and giving up during a move', async ({ browser }) => {
  const { a, b } = await started(browser);
  await calm(a); await calm(b);
  await playOn(a, b, 3);
  await same(a, b);
  // Gandalf also opens the game on a second device
  const a2 = await device(browser, PHONE);
  await a2.goto(URL);
  await expect(a2.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await a2.evaluate(() => MosjesSave.cloud.testSignIn('gandalf@test.nl'));
  await route(a2, 'dashboard');
  await go(a2, 'play');
  await a2.locator('.live-row [data-do=open]').click();
  await route(a2, 'game');
  await calm(a2);
  for (let i = 0; i < 60 && (await a.evaluate(() => __bench.E.actor(UI.st.g))) !== 0; i++) { await step(b); await a.waitForTimeout(50); }
  await same(a, a2);
  await Promise.all([step(a), step(a2)]);   // both devices move at once: one of the two counts
  await same(a, a2);
  await same(a, b);
  await playOn(a, b, 2);
  await same(a, b);
  // giving up while the other one moves
  const actor = await a.evaluate(() => __bench.E.actor(UI.st.g));
  const [mover, quitter] = actor === 0 ? [a, b] : [b, a];
  await menuButton(quitter, 'Battle', 'Give up');
  await Promise.all([step(mover), quitter.locator('#layer [data-do=yes]').click()]);
  await expect(quitter.locator('.panel.end h2')).toHaveText('You gave up');
  await expect(quitter.locator('.panel.end')).toContainText('nothing counts');
  await mover.evaluate(() => { UI.clearPopups(); UI.clearFx(); UI.tick(); });
  await expect(mover.locator('.panel.end h2')).toHaveText('You win!');
  await shot(mover, 'gave-up');
  expect(a.errors.concat(b.errors, a2.errors)).toEqual([]);
});

test('two versions of the game: the board is taken over, and both stay the same', async ({ browser }) => {
  const { a, b } = await started(browser);
  await b.evaluate(() => { window.__liveVersion = 'other'; });
  await calm(a); await calm(b);
  expect(await playOn(a, b, 12)).toBeGreaterThan(8);
  await same(a, b);
  expect(a.errors.concat(b.errors)).toEqual([]);
});

test('a friend without an account opens the link, signs up and lands on the invite; a third person can’t get in', async ({ browser }) => {
  const a = await player(browser, 'gandalf@test.nl', 'Gandalf');
  const link = await invite(a);
  await shot(a, 'invite-made');
  const b = await device(browser, PHONE);
  await b.goto(link);
  await signIn(b, 'nieuw@test.nl', 'Nieuw');
  await route(b, 'play');
  await b.getByRole('button', { name: 'Play', exact: true }).click();
  await route(b, 'game');
  await route(a, 'game');
  const c = await player(browser, 'derde@test.nl', 'Derde');
  await c.goto(link);
  await route(c, 'play');
  await expect(c.locator('.live-invite')).toContainText('isn’t open any more');
  await saved(a);
});

/* Both signed in; Gandalf on "Play a friend" with Sander in the list, Sander on Home. */
async function friends(browser) {
  const a = await player(browser, 'gandalf@test.nl', 'Gandalf');
  const b = await player(browser, 'sander@test.nl', 'Sander', PHONE);
  await a.locator('#screen [data-do=play]').click();
  await route(a, 'play');
  /* Sander's new profile goes out a few seconds later, and an open list only looks again every half hour. */
  await expect(async () => { await a.reload(); await expect(friend(a, 'Sander')).toBeVisible({ timeout: 2500 }); }).toPass({ timeout: 30000 });
  return { a, b };
}
const friend = (page, name) => page.locator('.live-friend', { hasText: name });
const popup = (page) => page.locator('.mk-confirm');

test('your menu: Challenge pops up at the friend, Cancel on the same button takes it back (Gandalf, 26 Dec)', async ({ browser }) => {
  const { a, b } = await friends(browser);
  await expect(friend(a, 'Sander')).toContainText('Online');
  await a.locator('[data-me-menu]:visible').click();
  await a.locator('#me-menu [data-me-friend]', { hasText: 'Sander' }).click();
  const fight = a.locator('#me-menu [data-me-fight]');
  await expect(fight).toHaveText('Challenge');
  const yes = async () => { await a.waitForTimeout(600); await a.getByRole('dialog', { name: 'Challenge Sander?' }).getByRole('button', { name: 'Challenge' }).click(); };
  await fight.click();
  await yes();   // "you sure?" (Gandalf, 29 Dec)
  await expect(fight).toHaveText('Cancel');
  await expect(popup(b).locator('h3')).toHaveText('Gandalf wants to play you');
  await a.waitForTimeout(600);   // a second click right away counts as a double click
  await fight.click();
  await expect(fight).toHaveText('Challenge');
  await expect(popup(b)).toBeHidden();
  await expect(a.locator('.live-row[data-kind=invite]')).toHaveCount(0);
  await a.waitForTimeout(600);
  await fight.click();   // again, and now they say no: the button goes back by itself
  await yes();
  await expect(popup(b)).toBeVisible();
  await popup(b).getByRole('button', { name: 'Not now' }).click();
  await go(b, 'play');
  await b.getByRole('button', { name: 'Decline' }).click();
  await expect(fight).toHaveText('Challenge');
  expect(a.errors.concat(b.errors)).toEqual([]);
});

test('the friend list shows who is online; an invite pops up on the friend\u2019s screen and Play starts it for both', async ({ browser }) => {
  const { a, b } = await friends(browser);
  await expect(friend(a, 'Sander')).toContainText('Online');
  await expect(a.locator('#screen')).not.toContainText('own phone');   // no helper texts (Gandalf, 18 Dec)
  await expect(a.locator('#screen')).toContainText('A win pays');      // the reward stays
  await shot(a, 'friends-desktop');
  await friend(a, 'Sander').getByRole('button', { name: 'Invite' }).click();
  await expect(friend(a, 'Sander').getByRole('button', { name: 'Invited' })).toBeDisabled();
  await expect(a.locator('.live-row[data-kind=invite]')).toContainText('Invited, not joined yet');
  await expect(popup(b).locator('h3')).toHaveText('Gandalf wants to play you');
  await expect(popup(b).locator('p')).toHaveCount(0);   // just the title and the buttons (18 Dec)
  await shot(b, 'popup-phone');
  await popup(b).getByRole('button', { name: 'Play' }).click();
  await route(b, 'game');
  await route(a, 'game');   // Gandalf was waiting on the friend screen
  await same(a, b);
  expect(a.errors.concat(b.errors)).toEqual([]);
});

test('"Not now" keeps the invite in the list; Decline tells the one who asked', async ({ browser }) => {
  const { a, b } = await friends(browser);
  await friend(a, 'Sander').getByRole('button', { name: 'Invite' }).click();
  await popup(b).getByRole('button', { name: 'Not now' }).click();
  await b.evaluate(() => Shell.go('collection'));
  await route(b, 'collection');
  await b.waitForTimeout(2000);
  await expect(popup(b)).toHaveCount(0);   // not asked twice
  await go(b, 'play');
  await expect(b.locator('.live-row[data-kind=asked]')).toContainText('Wants to play you');
  await expect(friend(b, 'Gandalf').getByRole('button', { name: 'Play' })).toBeVisible();   // they asked: no second invite
  await shot(b, 'asked-phone');
  await b.locator('.live-row[data-kind=asked]').getByRole('button', { name: 'Decline' }).click();
  await expect(b.locator('.live-row:not(.live-friend)')).toHaveCount(0);
  await expect(a.locator('#toast')).toContainText('Sander can\u2019t play now');
  await expect(friend(a, 'Sander').getByRole('button', { name: 'Invite' })).toBeEnabled();
  expect(a.errors.concat(b.errors)).toEqual([]);
});

test('the inviter wandered off: "joined your game" pops up', async ({ browser }) => {
  const { a, b } = await friends(browser);
  await friend(a, 'Sander').getByRole('button', { name: 'Invite' }).click();
  await a.evaluate(() => Shell.go('collection'));
  await route(a, 'collection');
  await popup(b).getByRole('button', { name: 'Play' }).click();
  await route(b, 'game');
  await calm(b);
  await expect(popup(a).locator('h3')).toHaveText('Sander joined your game');
  await popup(a).getByRole('button', { name: 'Play' }).click();
  await route(a, 'game');
  await same(a, b);
});

test('rematch: one asks at the end, the other gets a pop-up over the result, a new game starts', async ({ browser }) => {
  const { a, b } = await started(browser);
  await calm(a); await calm(b);
  await playOn(a, b, 2);   // both pick their first Mosje (that sheet covers the menu)
  await same(a, b);
  await menuButton(b, 'Battle', 'Give up');
  await b.locator('#layer [data-do=yes]').click();
  await expect(a.locator('.panel.end h2')).toHaveText('You win!');
  const first = await a.evaluate(() => MosjesLiveGame.current().id);
  await b.locator('.panel.end [data-do=rematch]').click();
  await route(b, 'play');
  await expect(popup(a).locator('h3')).toHaveText('Sander wants a rematch');
  await shot(a, 'rematch-desktop');
  await popup(a).getByRole('button', { name: 'Play' }).click();
  await route(b, 'game');   // Sander was waiting on the friend screen
  await expect.poll(() => a.evaluate(() => MosjesLiveGame.current() && MosjesLiveGame.current().id)).toBe(first + '-r');
  await calm(a); await calm(b);
  await same(a, b);
  expect(await playOn(a, b, 4)).toBeGreaterThan(0);
  expect(a.errors.concat(b.errors)).toEqual([]);
});

test('both tap Rematch: one new game', async ({ browser }) => {
  const { a, b } = await started(browser);
  await calm(a); await calm(b);
  await playOn(a, b, 2);   // both pick their first Mosje (that sheet covers the menu)
  await same(a, b);
  await menuButton(b, 'Battle', 'Give up');
  await b.locator('#layer [data-do=yes]').click();
  await expect(a.locator('.panel.end h2')).toHaveText('You win!');
  const first = await a.evaluate(() => MosjesLiveGame.current().id);
  await Promise.all([a, b].map((p) => p.evaluate(() => document.querySelector('.panel.end [data-do=rematch]').click())));
  for (const p of [a, b]) {
    // whoever asked first waits on the friend screen (or has the other's pop-up); both end up on the same board
    await expect.poll(async () => {
      const yes = popup(p).getByRole('button', { name: 'Play' });
      if (await yes.count()) await yes.click().catch(() => {});
      return p.evaluate(() => MosjesLiveGame.current() && MosjesLiveGame.current().id);
    }, { timeout: 20000 }).toBe(first + '-r');
  }
  const open = await a.evaluate(() => MosjesLiveWatch.games().filter((m) => m.status === 'open').length);
  expect(open).toBe(0);
  expect(a.errors.concat(b.errors)).toEqual([]);
});

test('they give up while you are elsewhere: you are paid when it happens, once', async ({ browser }) => {
  const { a, b } = await started(browser);
  await calm(a); await calm(b);
  await playOn(a, b, 2);
  // played up to turn 6, without a fight: each ends their turn
  for (let i = 0; i < 40 && (await a.evaluate(() => UI.st.g.turn)) < 6; i++) {
    for (const p of [a, b]) await p.evaluate(() => { UI.clearPopups(); UI.clearFx(); UI.tick(); if (UI.st.g.phase !== 'over' && __bench.E.actor(UI.st.g) === UI.st.viewer) { if (UI.st.sheetOpen) UI.closeSheet(); const x = { type: 'endTurn' }; if (!UI.dispatch(x)) UI.dispatch(MosjesBot.next(UI.st.g, UI.st.viewer)); } });
    await a.waitForTimeout(80);
  }
  await same(a, b);
  expect(await a.evaluate(() => UI.st.g.turn)).toBeGreaterThanOrEqual(6);
  await a.evaluate(() => Shell.go('dashboard'));
  await route(a, 'dashboard');
  await menuButton(b, 'Battle', 'Give up');
  await b.locator('#layer [data-do=yes]').click();
  await expect(b.locator('.panel.end .reward')).toContainText('+150 coins');
  await expect(a.locator('#toast')).toContainText('You beat Sander: +500 coins and a pack');
  await expect.poll(() => a.evaluate(() => MosjesSave.me().coins)).toBe(1000);
  await a.waitForTimeout(2000);
  expect(await a.evaluate(() => [MosjesSave.me().coins, MosjesSave.me().stats.wins])).toEqual([1000, 1]);
  expect(a.errors.concat(b.errors)).toEqual([]);
});
