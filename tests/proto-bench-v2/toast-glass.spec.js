// Bench v2: the small messages at the bottom are glossy glass like the pop-ups, without a line around them (Gandalf, 26 Dec
// 2026: "make this more glass/modern design like we have made for Battle/menu"). Phone and desktop, dark and light.
// Run: BENCH_PORT=5598 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs toast-glass
// Screenshots: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const TEXT = 'Sent to grading. It comes back today at 20:26 (in 30 min).';
const shot = async (page, name) => { if (process.env.SHOT_DIR) { await page.waitForTimeout(400); await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '.png' }); } };

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: +(process.env.DSF || 1) });

    test.beforeEach(async ({ page }) => {
      await page.goto(URL);
      await page.evaluate(() => {
        window.MosjesSave.reset();
        window.MosjesSave.create('Gandalf');
        window.MosjesCollection.giveStarter('sterke-jongens');
      });
      await page.goto(URL + '#collection');
      await page.locator('#screen .coll-grid [data-card]').first().waitFor();
    });

    for (const theme of ['dark', 'light']) {
      test('every small message is glass without a line, ' + theme, async ({ page }) => {
        await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
        await page.evaluate((text) => {
          window.MosjesSlabs.toast(text);
          for (const c of ['bh-toast', 'nv-bar']) {
            const el = document.createElement('div');
            el.className = c + ' glass'; el.innerHTML = '<span>Bought! Wrong one?</span><button class="btn small">Undo · 1:58</button>';
            document.body.append(el);
          }
        }, TEXT);
        for (const q of ['#toast', '.bh-toast', '.nv-bar']) {
          const s = await page.locator(q).evaluate((el) => {
            const c = getComputedStyle(el), blur = getComputedStyle(el, '::before'), gloss = getComputedStyle(el, '::after'), r = el.getBoundingClientRect();
            return { blur: blur.backdropFilter, own: c.backdropFilter, sheet: gloss.backgroundImage, line: c.borderTopWidth, text: c.color, left: r.left, right: innerWidth - r.right };
          });
          expect(s.blur).toContain('blur(12px)');
          expect(s.own).toBe('none');   // else the layer inside has nothing to blur
          expect(s.sheet).toContain('linear-gradient');
          expect(s.line).toBe('0px');
          expect(s.text).toBe('rgb(246, 244, 251)');   // dark glass in both looks
          expect(s.left).toBeGreaterThanOrEqual(12);
          expect(Math.abs(s.left - s.right)).toBeLessThan(2);
        }
        await page.evaluate(() => document.querySelectorAll('.bh-toast, .nv-bar').forEach((e) => e.remove()));
        await shot(page, name + '-' + theme);
        await page.evaluate(() => { document.getElementById('toast').hidden = true; });
        await page.evaluate(() => { const el = document.createElement('div'); el.className = 'bh-toast glass';
          el.innerHTML = '<span>Bought! Wrong one?</span><button class="btn small">Undo · 1:58</button><button class="bh-x">×</button>'; document.body.append(el); });
        await shot(page, name + '-' + theme + '-undo');
      });
    }

    test('the message leaves the bottom menu free, and hides again', async ({ page }) => {
      await page.evaluate((t) => window.MosjesSlabs.toast(t), TEXT);
      const box = await page.locator('#toast').boundingBox();
      const nav = await page.locator('.dnav').first().boundingBox();
      if (mobile) expect(box.y + box.height).toBeLessThanOrEqual(nav.y);
      await expect(page.locator('#toast')).toBeHidden({ timeout: 8000 });
    });

    test('in battle it sits at the very bottom, off the Bank', async ({ page }) => {
      await page.evaluate(() => { window.__bench.start('toast', 'bot'); window.UI.toast('Pick one of the pulsing Mosjes'); });
      await expect.poll(() => page.locator('#toast').evaluate((el) => getComputedStyle(el).bottom)).toBe(mobile ? '18px' : '24px');
    });
  });
}
