// Bench v2: a note per card in the admin's Card index, a "With notes" filter and "Copy notes" (Gandalf, 20 Dec 2026).
// Run: BENCH_PORT=5593 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs card-notes
import { test, expect } from '@playwright/test';

const SIZES = [['phone', { width: 412, height: 630 }, true], ['desktop', { width: 1920, height: 1080 }, false]];

async function index(page, godmode = true) {
  await page.goto('/prototypes/bench-v2/index.html?local' + (godmode ? '&godmode' : ''));
  await page.evaluate(() => {
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf');
    window.MosjesSave.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
    location.hash = '#card-index';
  });
}
const row = (page, id) => page.locator('.ci-list tbody tr[data-id="' + id + '"]');
const line = (page, id, note) => page.evaluate(([id, note]) => {
  const c = MOSJES_DECK.cards.find((x) => x.id === id);
  return '#' + String(c.number).padStart(3, '0') + ' ' + c.name + (c.epithet ? ' · ' + c.epithet : '') + ' (id ' + c.id + '): ' + note;
}, [id, note]);

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('write a note, see it, filter on it, copy it, clear it', async ({ page, context }, info) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      const writes = [];
      page.on('request', (r) => { if (/firestore|googleapis/.test(r.url())) writes.push(r.url()); });
      await index(page);
      const copy = page.locator('.ci-copy'), only = page.locator('.ci-only'), pop = page.locator('.ci-note-pop');
      await expect(copy).toHaveText('Copy notes (0)');
      await expect(copy).toBeDisabled();
      await expect(only).toHaveText('With notes (0)');

      // Every Note button is a 44px target on the screen
      const small = await page.locator('.ci-note-btn').evaluateAll((l) => l.filter((b) => { const r = b.getBoundingClientRect(); return r.height < 44 || r.right > innerWidth; }).length);
      expect(small).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

      // A note from the row
      const m = row(page, 'michelle-iron-tuk');
      await m.locator('.ci-note-btn').click();
      await expect(pop.locator('textarea')).toBeFocused();
      await pop.locator('textarea').fill('attack too weak');
      await page.screenshot({ path: info.outputPath('note-pop.png') });
      await pop.locator('[data-c=yes]').click();
      await expect(pop).toHaveCount(0);
      await expect(m.locator('.ci-note')).toHaveText('attack too weak');
      await expect(m.locator('.ci-note-btn')).toHaveAttribute('aria-pressed', 'true');
      await expect(m.locator('.ci-note-btn')).toHaveText('Edit note');
      await expect(m.locator('.ci-tick')).toHaveAttribute('aria-pressed', 'false');

      // Cancel keeps nothing
      await row(page, 'alyssa-bulldozer').locator('.ci-note-btn').click();
      await pop.locator('textarea').fill('not this');
      await pop.locator('[data-c=no]').click();
      await expect(row(page, 'alyssa-bulldozer').locator('.ci-note')).toBeHidden();

      // A note from the zoomed card (the detail pop-up)
      const j = row(page, 'jeffrey-strongman');
      await j.scrollIntoViewIfNeeded();
      await j.locator('.ci-thumb').click();
      await expect(page.locator('.czoom-act')).toHaveText('Add note');
      await expect(page.locator('.czoom-act')).toBeInViewport({ ratio: 1 });
      await page.screenshot({ path: info.outputPath('zoom.png') });
      await page.locator('.czoom-act').click();
      await expect(page.locator('.czoom')).toHaveCount(0);
      await pop.locator('textarea').fill('new art\nand a better name');
      await pop.locator('[data-c=yes]').click();
      await expect(j.locator('.ci-note')).toHaveText('new art\nand a better name');
      await j.locator('.ci-thumb').click();
      await expect(page.locator('.czoom-act')).toHaveText('Edit note');
      await page.locator('.czoom-x').click();

      // A tick alone also goes in the copy, with room to type after it
      await row(page, 'protector').locator('.ci-tick').click();
      await expect(copy).toHaveText('Copy notes (3)');
      await expect(only).toHaveText('With notes (2)');

      // Filter, also with a search; the search finds note text too
      await only.click();
      await expect(page.locator('.ci-list tbody tr:visible')).toHaveCount(2);
      await page.fill('.ci-search', 'weak');
      await expect(page.locator('.ci-list tbody tr:visible')).toHaveCount(1);
      await page.fill('.ci-search', '');
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: info.outputPath('with-notes.png') });

      // Kept on this device after a reload, not in the save
      await page.reload();
      await expect(row(page, 'michelle-iron-tuk').locator('.ci-note')).toHaveText('attack too weak');
      expect(await page.evaluate(() => JSON.stringify(window.MosjesSave.me()))).not.toContain('attack too weak');

      await copy.scrollIntoViewIfNeeded();
      await copy.click();
      await expect(page.locator('#toast')).toContainText('Copied');
      const want = 'MOSJES cards that need changes (3):\n\n' + [await line(page, 'protector', ''), await line(page, 'michelle-iron-tuk', 'attack too weak'),
        await line(page, 'jeffrey-strongman', 'new art\nand a better name')].join('\n');
      expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe(want);
      await page.screenshot({ path: info.outputPath('end.png') });

      // Clear note
      await row(page, 'michelle-iron-tuk').locator('.ci-note-btn').click();
      await pop.locator('.ci-note-clear').click();
      await expect(pop).toHaveCount(0);
      await expect(row(page, 'michelle-iron-tuk').locator('.ci-note')).toBeHidden();
      await expect(row(page, 'michelle-iron-tuk').locator('.ci-note-btn')).toHaveAttribute('aria-pressed', 'false');
      await expect(copy).toHaveText('Copy notes (2)');

      await page.evaluate(() => { localStorage.setItem('mosjes.bench.theme', 'light'); });
      await page.reload();
      await page.screenshot({ path: info.outputPath('light.png') });
      expect(writes).toEqual([]);
      expect(errors).toEqual([]);
    });
  });
}

// Gandalf, 20 Dec: "sort on 'needs changes' / 'has comments'"
for (const [name, viewport, mobile] of SIZES) {
  test(name + ': Needs changes and With notes filters (either), and Marked first', async ({ page }, info) => {
    await page.setViewportSize(viewport);
    await index(page);
    const shown = () => page.locator('.ci-list tbody tr:visible').evaluateAll((l) => l.map((tr) => tr.dataset.id));
    const nums = () => page.locator('.ci-list tbody tr').evaluateAll((l) => l.map((tr) => tr.querySelector('.ci-no').textContent));
    const ticked = page.locator('.ci-ticked'), only = page.locator('.ci-only'), first = page.locator('.ci-first');
    const all = await nums();
    await row(page, 'jeffrey-strongman').locator('.ci-tick').click();
    await row(page, 'protector').locator('.ci-tick').click();
    await row(page, 'michelle-iron-tuk').locator('.ci-note-btn').click();
    await page.locator('.ci-note-pop textarea').fill('attack too weak');
    await page.locator('.ci-note-pop [data-c=yes]').click();
    await expect(ticked).toHaveText('Needs changes (2)');
    await expect(only).toHaveText('With notes (1)');

    await ticked.click();
    expect(await shown()).toEqual(['protector', 'jeffrey-strongman']);
    await only.click();   // both on: either
    expect(await shown()).toEqual(['protector', 'michelle-iron-tuk', 'jeffrey-strongman']);
    await ticked.click();
    expect(await shown()).toEqual(['michelle-iron-tuk']);
    await only.click();
    expect((await shown()).length).toBe(all.length);

    await first.click();
    const sorted = await nums();
    expect(sorted.slice(0, 3)).toEqual(['#001', '#012', '#045']);
    expect(sorted.slice(3)).toEqual(all.filter((n) => !['#001', '#012', '#045'].includes(n)));
    await expect(first).toHaveAttribute('aria-pressed', 'true');
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: info.outputPath('marked-first.png') });
    await first.click();
    expect(await nums()).toEqual(all);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

// Gandalf, 2 Jan 2027: "i want to copy only the ''needs changes'' one": with a filter on, Copy notes counts and copies that filter's cards
for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    test('Copy notes follows the filter that is on', async ({ page, context }, info) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await index(page);
      await page.evaluate(() => {
        MosjesCardNotes.set('michelle-iron-tuk', 'attack too weak');
        MosjesCardNotes.set('jeffrey-strongman', 'new art');
        MosjesCardTicks.toggle('jeffrey-strongman'); MosjesCardTicks.toggle('protector');
      });
      await page.reload();
      const copy = page.locator('.ci-copy'), ticked = page.locator('.ci-ticked'), only = page.locator('.ci-only');
      const copied = async () => {
        await page.evaluate(() => navigator.clipboard.writeText(''));
        await copy.click();
        await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).not.toBe('');
        return (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
      };
      const text = (...l) => 'MOSJES cards that need changes (' + l.length + '):\n\n' + l.join('\n');
      const pr = await line(page, 'protector', ''), mi = await line(page, 'michelle-iron-tuk', 'attack too weak'), je = await line(page, 'jeffrey-strongman', 'new art');
      await expect(copy).toHaveText('Copy notes (3)');

      await ticked.click();
      await expect(copy).toHaveText('Copy notes (2)');
      await page.screenshot({ path: info.outputPath('copy-needs-changes.png') });
      expect(await copied()).toBe(text(pr, je));

      // A tick taken off while the filter is on counts at once
      await row(page, 'protector').locator('.ci-tick').click();
      await expect(copy).toHaveText('Copy notes (1)');
      expect(await copied()).toBe(text(je));

      await ticked.click(); await only.click();   // With notes alone
      await expect(copy).toHaveText('Copy notes (2)');
      expect(await copied()).toBe(text(mi, je));
      await only.click();   // no filter: everything again
      await expect(copy).toHaveText('Copy notes (2)');

      // Nothing in the filter: nothing to copy, though there are notes
      await row(page, 'jeffrey-strongman').locator('.ci-tick').click();
      await ticked.click();
      await expect(copy).toHaveText('Copy notes (0)');
      await expect(copy).toBeDisabled();
    });
  });
}

test('a normal player has no Card index, so no notes', async ({ page }) => {
  await page.evaluate(() => 0);
  await index(page, false);
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await expect(page.locator('.ci-note-btn, .ci-copy')).toHaveCount(0);
});
