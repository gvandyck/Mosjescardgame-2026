/* Bench v2: the spliff check (Gandalf, 22 Dec 2026: "i want to give some free gradings for donating"). Runs with the usage
   check every 15 minutes (.github/workflows/bench-usage-watch.yml on main). For every spliffs/{orderId} with done == false
   (filed by js/app/spliff.js after PayPal said paid) it asks PayPal for that order with Gandalf's own app key: only a payment
   that is COMPLETED, exactly one of the prices in PACKS, to him, with this player's account as custom_id, adds that price's
   fast tickets (and Comets boost). One commit marks the payment done and adds the tickets, so a payment never counts twice.
   Secrets: PAYPAL_CLIENT_ID, PAYPAL_SECRET (his live PayPal REST app), FIREBASE_SERVICE_ACCOUNT. No PayPal secret = "not set
   up yet", and the run stays green. The repo is public: the log shows counts only, never names, ids or amounts per person.
   Test: tests/proto-bench-v2/spliffs.test.ts. */
'use strict';

/* Keep in step with js/market/config.js spliff. signs / duure: written on the order, the player's own game adds them
   (js/app/spliff-extras.js). */
const PACKS = { '4.20': { tickets: 50, comets: 1 }, '1.33': { tickets: 15, comets: 0, signs: 7 } };
/* Prices from before: a tab still open on the old game can pay them. */
const OLD = { '1.37': { tickets: 15, comets: 0 } };
const GIVE_UP = 2 * 24 * 3600 * 1000;
const API = 'https://api-m.paypal.com';

async function paypal(id, secret, fetchFn) {
  const f = fetchFn || fetch;
  const r = await f(API + '/v1/oauth2/token', { method: 'POST', body: 'grant_type=client_credentials',
    headers: { Authorization: 'Basic ' + Buffer.from(id + ':' + secret).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' } });
  if (!r.ok) throw Object.assign(new Error('paypal login failed'), { code: 'paypal-' + r.status });
  const token = (await r.json()).access_token;
  return {
    async order(orderId) {
      const o = await f(API + '/v2/checkout/orders/' + encodeURIComponent(orderId), { headers: { Authorization: 'Bearer ' + token } });
      if (o.status === 404) return null;
      if (!o.ok) throw Object.assign(new Error('paypal order failed'), { code: 'paypal-' + o.status });
      return o.json();
    }
  };
}

const captured = (order) => { const pu = ((order && order.purchase_units) || [])[0] || {}; return ((pu.payments || {}).captures || [])[0]; };
const paidMoney = (order) => { const cap = captured(order); return (cap && cap.amount) || (((order && order.purchase_units) || [])[0] || {}).amount || {}; };
/* What this payment buys, by its exact price; null = not one of ours. */
function pack(order) {
  const m = paidMoney(order);
  return m.currency_code !== 'EUR' ? null : Object.hasOwn(PACKS, m.value) ? PACKS[m.value] : Object.hasOwn(OLD, m.value) ? OLD[m.value] : null;
}

/* 'ok' | 'wait' (not finished yet) | 'no' (never counts). */
function verdict(order, uid) {
  if (!order) return 'no';
  const pu = (order.purchase_units || [])[0] || {};
  const cap = captured(order);
  if (pu.custom_id !== uid || !pack(order)) return 'no';
  if (order.status === 'COMPLETED' && cap && cap.status === 'COMPLETED') return 'ok';
  if (cap && /DECLINED|REFUNDED|FAILED/.test(cap.status || '')) return 'no';
  return 'wait';
}

const ms = (t) => (t instanceof Date ? t.getTime() : +t || 0);

async function run({ db, pay, now }) {
  const at = now || Date.now();
  const open = await db.where('spliffs', 'done', 'EQUAL', false);
  const out = { checked: open.length, paid: 0, refused: 0, waiting: 0 };
  for (const s of open) {
    const order = await pay.order(s.id), v = verdict(order, s.uid);
    if (v === 'wait' && at - ms(s.at) < GIVE_UP) { out.waiting++; continue; }
    const ok = v === 'ok', got = ok ? pack(order) : { tickets: 0, comets: 0 };
    const extra = {};
    for (const k of ['signs', 'duure']) if (got[k]) extra[k] = got[k];
    const writes = [{ update: { name: db.name('spliffs/' + s.id), fields: db.fields({ done: true, result: ok ? 'paid' : 'refused', tickets: got.tickets, comets: got.comets, ...extra, checked: new Date(at) }) },
      updateMask: { fieldPaths: ['done', 'result', 'tickets', 'comets', ...Object.keys(extra), 'checked'] }, currentDocument: { exists: true } }];
    if (ok) writes.push({ transform: { document: db.name('tickets/' + s.uid), fieldTransforms: [
      { fieldPath: 'bought', increment: { integerValue: String(got.tickets) } }, { fieldPath: 'used', increment: { integerValue: '0' } },
      // + one Comets boost with the €4,20 one (Gandalf, 22 Dec: js/app/comet-store.js); cometsUsed +0 so a new tickets doc has every field
      { fieldPath: 'comets', increment: { integerValue: String(got.comets) } }, { fieldPath: 'cometsUsed', increment: { integerValue: '0' } }] } });
    await db.commit(writes);
    ok ? out.paid++ : out.refused++;
  }
  return out;
}

async function main() {
  const id = process.env.PAYPAL_CLIENT_ID, secret = process.env.PAYPAL_SECRET, raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!id || !secret || !raw) { console.log('Spliffs: not set up yet (PayPal or Firebase key missing).'); return; }
  try {
    const db = await require('../push/firestore.cjs').open(JSON.parse(raw));
    const r = await run({ db, pay: await paypal(id, secret) });
    console.log('Spliffs: ' + r.checked + ' to check, ' + r.paid + ' paid (tickets added), ' + r.refused + ' refused, ' + r.waiting + ' waiting.');
  } catch (e) {
    console.log('::error::The spliff check could not run: ' + (e.code || 'error'));
    process.exitCode = 1;
  }
}

if (require.main === module) main();
module.exports = { run, verdict, paypal, PACKS, OLD };
