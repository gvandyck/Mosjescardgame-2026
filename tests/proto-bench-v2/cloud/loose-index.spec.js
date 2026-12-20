// Bench v2, 20 Dec 2026: the loose cards' summary market/looseIndex (js/market/loose-index.js). The Market screens read one
// document instead of every loose record. Built once from the records the shop already holds; every sell and buy writes
// its entry in the same write, and the rules refuse a record write that leaves the summary behind.
// On the Firebase emulator, through the real game code and rules. Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
const DOCS = FS + '/v1/projects/' + P + '/databases/(default)/documents';
const OWNER = { Authorization: 'Bearer owner' };
const ID = 'michelle-iron-tuk';
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
});

const copy = (uid, finish) => ({ mapValue: { fields: { uid: { stringValue: uid }, finish: { stringValue: finish } } } });
/* What the shop held before 20 Dec: records, no summary. */
async function oldShop(request) {
  const rec = (finish, n) => ({ update: { name: 'projects/' + P + '/databases/(default)/documents/loose/' + ID + '_' + finish, fields: {
    cardId: { stringValue: ID }, finish: { stringValue: finish }, ask: { integerValue: '7' },
    list: { arrayValue: { values: Array.from({ length: n }, (_, i) => copy(finish + i, finish)) } } } } });
  const r = await request.post(DOCS + ':commit', { headers: OWNER, data: { writes: [rec('normal', 3), rec('holo', 1)] } });
  expect(r.ok()).toBe(true);
}
/* The summary and the records as the server has them: { key: [entry n, record copies] }. */
async function server(request) {
  const get = async (path) => (await (await request.get(DOCS + '/' + path, { headers: OWNER })).json());
  const idx = (await get('market/looseIndex')).fields;
  const recs = (idx && idx.recs.mapValue.fields) || {};
  const out = {};
  for (const k of Object.keys(recs)) {
    const rec = await get('loose/' + k);
    out[k] = [+recs[k].mapValue.fields.n.integerValue, ((rec.fields.list.arrayValue || {}).values || []).length];
  }
  return out;
}
async function player(page, email, name) {
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate((e) => MosjesSave.cloud.testSignIn(e), email);
  await page.fill('#name', name);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
}

test('the summary is built from the old records, the Market shows them, and every move keeps it exact', async ({ page, request }) => {
  test.setTimeout(120000);
  await oldShop(request);
  await player(page, 'anna@test.nl', 'Anna');
  await page.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 100000; }));
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  await page.goto(URL + '#market');
  await expect(page.locator('.mk-loose li')).toHaveCount(2);
  await expect.poll(() => server(request)).toEqual({ [ID + '_normal']: [3, 3], [ID + '_holo']: [1, 1] });

  /* Buy one, sell two: the summary moves with the records. */
  expect((await page.evaluate((ID) => MarketService.buyRaw(ID, 'normal'), ID)).error).toBeUndefined();
  await page.evaluate((ID) => MosjesSave.changeMe((p) => { MosjesCopies.add(p, ID, 'normal'); MosjesCopies.add(p, ID, 'wavey'); }), ID);
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  const sold = await page.evaluate((ID) => MarketService.sellRaw(MosjesCopies.list(MosjesSave.me(), ID).filter((c) => c.finish !== 'holo').slice(-2).map((c) => ({ id: ID, uid: c.uid }))), ID);
  expect(sold.error).toBeUndefined();
  const now = await server(request);
  Object.values(now).forEach(([n, list]) => expect(n).toBe(list));
  expect(Object.keys(now).length).toBeGreaterThanOrEqual(2);
  await expect(page.locator('.mk-loose li')).not.toHaveCount(0);
});

test('a record written without its summary entry is refused by the rules', async ({ page, request }) => {
  test.setTimeout(120000);
  await oldShop(request);
  await player(page, 'anna@test.nl', 'Anna');
  await page.goto(URL + '#market');
  await expect(page.locator('.mk-loose li')).toHaveCount(2);
  /* A loose sale exactly as the game did it before 20 Dec: the record only. */
  const sell = (withEntry) => page.evaluate(async ([ID, withEntry]) => {
    const F = MosjesFire, fs = F.fs(), uid = F.uid;
    await MosjesSave.changeMe((p) => { MosjesCopies.add(p, ID, 'holo'); });
    await MosjesSave.cloud.flush();
    try {
      await fs.runTransaction(F.api().db, async (tx) => {
        const rec = (await tx.get(F.ref('loose/' + ID + '_holo'))).data(), ps = (await tx.get(F.ref('players/' + uid))).data();
        const c = ps.copies[ID].find((x) => x.finish === 'holo' && rec.list.every((y) => y.uid !== x.uid));
        const next = Object.assign({}, rec, { list: rec.list.concat([c]) });
        tx.set(F.ref('loose/' + ID + '_holo'), next);
        if (withEntry) tx.set(F.ref(F.INDEX), { recs: { [ID + '_holo']: F.looseEntry(next) } }, { merge: true });
        tx.set(F.ref('players/' + uid), Object.assign({}, ps, { coins: ps.coins + 50, copies: Object.assign({}, ps.copies, { [ID]: ps.copies[ID].filter((x) => x.uid !== c.uid) }) }));
      });
      return 'written';
    } catch (e) { return e.code; }
  }, [ID, withEntry]);
  expect(await sell(false)).toBe('permission-denied');
  expect(await sell(true)).toBe('written');   // the same sale with its entry: so it was the summary that was missing
});
