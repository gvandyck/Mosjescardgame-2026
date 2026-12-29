// Bench v2: the spliff check (Gandalf, 22 Dec 2026: free gradings for a €4,20 donation). Only a real, finished PayPal payment
// of €4,20 from that player's own account adds the tickets, once; everything else never counts. Made-up PayPal and database.
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { run, verdict, paypal, PACKS } = require('../../prototypes/bench-v2/tools/paypal/spliffs.cjs');

const order = (o: any = {}) => ({
  status: o.status || 'COMPLETED',
  purchase_units: [{ custom_id: o.uid ?? 'u1', amount: { currency_code: o.cur || 'EUR', value: o.value || '4.20' },
    payments: { captures: [{ status: o.cap || 'COMPLETED', amount: { currency_code: o.cur || 'EUR', value: o.value || '4.20' } }] } }]
});

function fakeDb(claims: any[]) {
  const commits: any[] = [];
  return {
    commits,
    where: async (c: string, f: string, op: string, v: any) => (c === 'spliffs' && f === 'done' && op === 'EQUAL' && v === false ? claims : []),
    name: (p: string) => 'N/' + p,
    fields: (d: any) => d,
    commit: async (w: any) => { commits.push(w); return {}; }
  };
}

describe('verdict', () => {
  it('a finished €4,20 payment from that player counts', () => expect(verdict(order(), 'u1')).toBe('ok'));
  it('someone else\'s payment never counts', () => expect(verdict(order({ uid: 'u2' }), 'u1')).toBe('no'));
  it('a different amount or currency never counts', () => {
    for (const value of ['0.01', '1.36', '1.30', '4.19', 'constructor']) expect(verdict(order({ value }), 'u1')).toBe('no');
    expect(verdict(order({ value: '1.37' }), 'u2')).toBe('no');
    expect(verdict(order({ cur: 'USD' }), 'u1')).toBe('no');
  });
  it('an unknown order never counts', () => expect(verdict(null, 'u1')).toBe('no'));
  it('a payment still pending waits; a refused one never counts', () => {
    expect(verdict(order({ status: 'APPROVED', cap: 'PENDING' }), 'u1')).toBe('wait');
    expect(verdict(order({ cap: 'DECLINED' }), 'u1')).toBe('no');
  });
});

describe('one run', () => {
  const now = Date.parse('2026-12-22T12:00:00Z');
  it('a real payment: marked done and 50 tickets added in ONE commit', async () => {
    const db = fakeDb([{ id: 'ORDER1', uid: 'u1', at: new Date(now - 60000), done: false }]);
    const r = await run({ db, pay: { order: async () => order() }, now });
    expect(r).toEqual({ checked: 1, paid: 1, refused: 0, waiting: 0 });
    expect(db.commits).toHaveLength(1);
    const [mark, add] = db.commits[0];
    expect(mark.update.name).toBe('N/spliffs/ORDER1');
    expect(mark.update.fields).toMatchObject({ done: true, result: 'paid', tickets: 50 });
    expect(mark.currentDocument).toEqual({ exists: true });
    expect(add.transform.document).toBe('N/tickets/u1');
    expect(add.transform.fieldTransforms[0]).toEqual({ fieldPath: 'bought', increment: { integerValue: '50' } });
    expect(add.transform.fieldTransforms[2]).toEqual({ fieldPath: 'comets', increment: { integerValue: '1' } });   // + one Comets boost
    expect(mark.update.fields.comets).toBe(1);
  });
  it('the small one (Gandalf, 29 Dec): €1,33 adds 15 tickets, no Comets boost, and writes 7 signatures on the order', async () => {
    const db = fakeDb([{ id: 'ORDER3', uid: 'u1', at: new Date(now - 60000), done: false }]);
    expect((await run({ db, pay: { order: async () => order({ value: '1.33' }) }, now })).paid).toBe(1);
    const [mark, add] = db.commits[0];
    expect(mark.update.fields).toMatchObject({ result: 'paid', tickets: 15, comets: 0, signs: 7 });
    expect(mark.updateMask.fieldPaths).toContain('signs');
    expect(add.transform.fieldTransforms[0].increment).toEqual({ integerValue: '15' });
    expect(add.transform.fieldTransforms[2]).toEqual({ fieldPath: 'comets', increment: { integerValue: '0' } });
  });
  it('€1,37, the price of a few hours, still counts for a tab that was open, without the extra', async () => {
    const db = fakeDb([{ id: 'ORDER4', uid: 'u1', at: new Date(now - 60000), done: false }]);
    expect((await run({ db, pay: { order: async () => order({ value: '1.37' }) }, now })).paid).toBe(1);
    expect(db.commits[0][0].update.fields).toMatchObject({ result: 'paid', tickets: 15, comets: 0 });
    expect('signs' in db.commits[0][0].update.fields).toBe(false);
  });
  it('a fake claim: marked refused, no tickets', async () => {
    const db = fakeDb([{ id: 'FAKE123456', uid: 'u1', at: new Date(now), done: false }]);
    const r = await run({ db, pay: { order: async () => null }, now });
    expect(r.refused).toBe(1);
    expect(db.commits[0]).toHaveLength(1);
    expect(db.commits[0][0].update.fields.result).toBe('refused');
  });
  it('pending: left for the next run; after 2 days it is refused', async () => {
    const pending = { order: async () => order({ status: 'APPROVED', cap: 'PENDING' }) };
    const db = fakeDb([{ id: 'ORDER2', uid: 'u1', at: new Date(now - 3600000), done: false }]);
    expect((await run({ db, pay: pending, now })).waiting).toBe(1);
    expect(db.commits).toHaveLength(0);
    const old = fakeDb([{ id: 'ORDER2', uid: 'u1', at: new Date(now - 3 * 86400000), done: false }]);
    expect((await run({ db: old, pay: pending, now })).refused).toBe(1);
  });
});

describe('PayPal login', () => {
  it('asks a token with the app key, then the order with it', async () => {
    const calls: any[] = [];
    const f = async (url: string, o: any) => {
      calls.push([url, o]);
      if (url.endsWith('/v1/oauth2/token')) return { ok: true, status: 200, json: async () => ({ access_token: 'T' }) };
      return { ok: true, status: 200, json: async () => order() };
    };
    const p = await paypal('id', 'secret', f);
    await p.order('ORDER1');
    expect(calls[0][1].headers.Authorization).toBe('Basic ' + Buffer.from('id:secret').toString('base64'));
    expect(calls[1][0]).toBe('https://api-m.paypal.com/v2/checkout/orders/ORDER1');
    expect(calls[1][1].headers.Authorization).toBe('Bearer T');
  });
});

it('the check and the game agree on every price, its tickets and its Comets boosts', () => {
  const w: any = {};
  new Function('window', 'globalThis', readFileSync('prototypes/bench-v2/js/market/config.js', 'utf8'))(w, w);
  const c = w.MosjesMarketConfig.spliff;
  const game = Object.fromEntries([c, c.small].map((p: any) => [p.euros, Object.fromEntries(Object.entries(p).filter(([k]) => ['tickets', 'comets', 'signs', 'duure'].includes(k)))]));
  expect(game).toEqual(PACKS);
  expect(PACKS).toEqual({ '4.20': { tickets: 50, comets: 1 }, '1.33': { tickets: 15, comets: 0, signs: 7 } });
});
