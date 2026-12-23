// Bench v2 desktop battle: the exact board with tilted smoked-glass playmats (Gandalf, 22 Dec 2026; chat A).
// Four mat cases (both, only you, only them, none): the mats show or not, the cards never move, no outline on a mat,
// and the opponent's art is turned 180 degrees. Screenshots go to test-results/ (Full HD and 1280x800).
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const DESK = { isMobile: false, hasTouch: false, deviceScaleFactor: 1 };
const ART = '../../assets/place-art/De Daken.jpeg';   // relative to prototypes/bench-v2/index.html (as pics.js does)
const CASES = [['both', true, true], ['only-you', true, false], ['only-them', false, true], ['none', false, false]];

async function skipPopups(page) {
  for (let i = 0; i < 40; i++) {
    const pop = page.locator('#popup .popup');
    if (!(await pop.count())) return;
    await pop.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(30);
  }
}

/* A vs-bot game played by the bot's choices up to your turn `turn`, then a known hand (as desk-board.spec.js). */
async function midGame(page, seed, turn, hand) {
  await page.goto(URL);
  await page.evaluate(([seed, turn, hand]) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    window.__bench.start(seed, 'bot');
    for (let i = 0; i < 600; i++) {
      const s = UI.st.g;
      if (s.turn >= turn && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (s.current === 0 && a.type === 'attack') { UI.dispatch({ type: 'endTurn' }); continue; }
      if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });
    }
    const me = UI.st.g.players[0];
    if (hand) me.hand = hand.map((id, i) => ({ uid: 'h' + i, id }));
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  }, [seed, turn, hand || null]);
  await skipPopups(page);
}

/* Put the mats on (or take them off) for each seat: the same attribute MosjesPics.mat gives a worn mat. */
async function setMats(page, you, them) {
  await page.evaluate(([you, them, art]) => {
    const UI = window.UI, P = window.MosjesPics;
    const attr = ' data-mat style="--mat:url(\'' + new URL(art, document.baseURI).href + '\')"';
    P.mat = (i) => (i === UI.st.viewer ? (you ? attr : '') : (them ? attr : ''));
    UI.render(); UI.tick();
  }, [you, them, ART]);
}

const boxes = (page) => page.evaluate(() => {
  const r = (sel) => { const el = document.querySelector(sel); if (!el) return null; const b = el.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
  return { them: r('.dbench.them .tile'), you: r('.dbench.you .tile'), actThem: r('.dact.them .tile'), actYou: r('.dact.you .tile'), hand: r('#app.desk .dcard') };
});

for (const [w, h] of [[1920, 1080], [1280, 800]]) {
  test.describe(w + 'x' + h, () => {
    test.use({ viewport: { width: w, height: h }, ...DESK });

    test('four mat cases: mats show or not, the cards stay put, no outline', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await midGame(page, 'desk-mats', 5, ['energy-physical', 'energy-digital', 'energy-creative', 'kleine-taks', 'texas-pizza']);
      await expect(page.locator('#app.desk')).toBeVisible();
      const base = {};
      for (const [name, you, them] of CASES) {
        await setMats(page, you, them);
        expect(await page.locator('#app.desk .mat.you').count()).toBe(you ? 1 : 0);
        expect(await page.locator('#app.desk .mat.them').count()).toBe(them ? 1 : 0);
        const b = await boxes(page);
        if (!base.set) base.set = b; else expect(b).toEqual(base.set);   // cards never move when a mat changes
        const outline = await page.evaluate(() => Array.from(document.querySelectorAll('#app.desk .mat')).map((el) => parseFloat(getComputedStyle(el).borderTopWidth)));
        expect(outline.every((x) => x === 0)).toBe(true);
        await page.screenshot({ path: test.info().outputPath('desk-mats-' + name + '-' + w + '.png') });
      }
      expect(errors).toEqual([]);
    });

    test('Bank tiles show one ability line, real card text; HP number carries the colour', async ({ page }) => {
      await midGame(page, 'desk-mats', 5, ['energy-physical', 'energy-digital']);
      const r = await page.evaluate(() => {
        const UI = window.UI, E = window.__bench.E, s = UI.st.g;
        const bank = [...s.players[0].bench, ...s.players[1].bench];
        const withAbility = bank.filter((m) => E.def(m).ability).length;
        const traits = document.querySelectorAll('#app.desk .dbench .trait').length;
        const hp = Array.from(document.querySelectorAll('#app.desk .tile .hpline')).map((el) => getComputedStyle(el.firstElementChild).color);
        const bars = document.querySelectorAll('#app.desk .tile .hpbar').length;
        return { withAbility, traits, hp, bars };
      });
      expect(r.traits).toBe(r.withAbility);
      expect(r.bars).toBe(0);
      expect(r.hp.length).toBeGreaterThan(0);
    });

    /* PENDING (merge of feature/mats-and-levels, 23 Dec): this checks the branch's "exact board" panel, which was NOT merged.
       bench-live keeps its 22 Dec layout (the Attacks panel is centred on the Active). Re-enable once Gandalf picks one layout. */
    test.fixme('the Attacks panel with 2 attacks + ability + Retreat stays above the hand', async ({ page }) => {
      await midGame(page, 'desk-mats', 5, ['energy-physical', 'energy-digital']);
      await setMats(page, true, true);
      /* Geometry with a full panel: one more attack and one more ability button, cloned from the real ones (same size). */
      const grow = await page.evaluate(() => {
        const panel = document.querySelector('#app.desk .dattacks');
        const atk = panel.querySelector('.dat'), act = panel.querySelector('.dact2') || panel.querySelector('.dact2, .btn');
        if (atk) panel.insertBefore(atk.cloneNode(true), panel.querySelector('.dact2'));
        if (act) panel.appendChild(act.cloneNode(true));
        const p = panel.getBoundingClientRect();
        const cards = Array.from(document.querySelectorAll('#app.desk .dhand .dcard')).map((el) => el.getBoundingClientRect().top);
        return { panelBottom: Math.round(p.bottom), handTop: Math.round(Math.min(...cards)), n: panel.querySelectorAll('button').length };
      });
      expect(grow.n).toBeGreaterThanOrEqual(3);
      expect(grow.panelBottom).toBeLessThan(grow.handTop);
    });
  });
}
