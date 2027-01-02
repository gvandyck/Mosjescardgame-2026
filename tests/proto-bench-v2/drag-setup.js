// Shared by bank-spots.spec.js and desk-drag-play.spec.js: dragging a hand card by mouse on the desktop battle board.
/* Where to press a hand card: the middle of its width, a third down. (The game lifts the card whose strip of the fan the
   mouse is in, js/ui/desk-hover.js, and the middle of a card is always in its own strip.) */
export const grip = (page, uid) => page.evaluate((uid) => {
  const r = document.querySelector('#app .dcard[data-uid="' + uid + '"]').getBoundingClientRect();
  return { x: r.left + r.width / 2, y: Math.min(r.top + r.height * 0.3, window.innerHeight - 8) };
}, uid);

/* A point on the board, given in px of the 1920 x 1080 table. */
export const table = (page, x, y) => page.evaluate(([x, y]) => {
  const r = document.querySelector('#app .stage').getBoundingClientRect(), k = window.UI.deskScale(window.innerWidth, window.innerHeight);
  return { x: r.left + x * k, y: r.top + y * k };
}, [x, y]);

/* The middle of an element. */
export const middle = (page, sel) => page.evaluate((sel) => {
  const r = window.UI.flatRect(document.querySelector(sel));
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}, sel);

/* The "what happened" pop-up of the last play waits for a tap: tap it away. */
export async function tapAway(page) {
  for (let i = 0; i < 10; i++) {
    const pop = page.locator('#popup .popup');
    if (!(await pop.count())) return;
    await pop.click({ timeout: 2000, position: { x: 12, y: 12 } }).catch(() => {});
    await page.waitForTimeout(30);
  }
}

/* Press a hand card (and keep it pressed). The mouse first leaves the hand, so no card is still lifted over its neighbour. */
export async function press(page, uid) {
  await tapAway(page);
  await page.mouse.move(4, 4);
  const from = await grip(page, uid);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  return from;
}

/* Press a hand card, move it to a point, and (unless hold) let go there. */
export async function drag(page, uid, to, hold) {
  const from = await press(page, uid);
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 6 });
  await page.mouse.move(to.x, to.y, { steps: 6 });
  if (!hold) await page.mouse.up();
}

/* De Bank of one side as it lies on the table: [uid | null, uid | null, uid | null], left to right. */
export const bank = (page, who) => page.evaluate((who) =>
  Array.from(document.querySelectorAll('#app .dbench.' + who + ' > *')).map((el) => el.dataset.mos || null), who || 'you');

/* What the game itself holds for player p. */
export const game = (page, p) => page.evaluate((p) => {
  const s = window.UI.st.g, pl = s.players[p || 0];
  const mine = window.MosjesEngine.placeOf(s, 0);
  return { hand: pl.hand.map((c) => c.uid), bench: pl.bench.map((m) => m.uid), active: pl.active && pl.active.uid, welloe: pl.discard.map((c) => c.uid), place: mine ? [mine.uid, mine.owner] : null }   // your own Place;
}, p);
