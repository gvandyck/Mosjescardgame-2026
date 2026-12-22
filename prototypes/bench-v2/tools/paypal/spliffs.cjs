/* Bench v2: the spliff check (Gandalf, 22 Dec 2026: "i want to give some free gradings for donating"). Runs with the usage
   check every 15 minutes (.github/workflows/bench-usage-watch.yml on main). For every spliffs/{orderId} with done == false
   (filed by js/app/spliff.js after PayPal said paid) it asks PayPal for that order with Gandalf's own app key: only a payment
   that is COMPLETED, €4,20 (config spliff.euros), to him, with this player's account as custom_id, adds `tickets` fast
   tickets. One commit marks the payment done and adds the tickets, so a payment never counts twice.
   Secrets: PAYPAL_CLIENT_ID, PAYPAL_SECRET (his live PayPal REST app), FIREBASE_SERVICE_ACCOUNT. No PayPal secret = "not set
   up yet", and the run stays green. The repo is public: the log shows counts only, never names, ids or amounts per person.
   Test: tests/proto-bench-v2/spliffs.test.ts. */
'use strict';

const EUROS = '4.20', TICKETS = 50, COMETS = 1, GIVE_UP = 2 * 24 * 3600 * 1000;   // keep in step with js/market/config.js spliff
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

/* 'ok' | 'wait' (not finished yet) | 'no' (never counts). */
function verdict(order, uid) {
  if (!order) return 'no';
  const pu = (order.purchase_units || [])[0] || {};
  const cap = ((pu.payments || {}).captures || [])[0];
  const money = (cap && cap.amount) || pu.amount || {};
  if (pu.custom_id !== uid || money.currency_code !== 'EUR' || money.value !== EUROS) return 'no';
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
    const v = verdict(await pay.order(s.id), s.uid);
    if (v === 'wait' && at - ms(s.at) < GIVE_UP) { out.waiting++; continue; }
    const ok = v === 'ok';
    const writes = [{ update: { name: db.name('spliffs/' + s.id), fields: db.fields({ done: true, result: ok ? 'paid' : 'refused', tickets: ok ? TICKETS : 0, comets: ok ? COMETS : 0, checked: new Date(at) }) },
      updateMask: { fieldPaths: ['done', 'result', 'tickets', 'comets', 'checked'] }, currentDocument: { exists: true } }];
    if (ok) writes.push({ transform: { document: db.name('tickets/' + s.uid), fieldTransforms: [
      { fieldPath: 'bought', increment: { integerValue: String(TICKETS) } }, { fieldPath: 'used', increment: { integerValue: '0' } },
      // + one Comets boost (Gandalf, 22 Dec: js/app/comet-store.js); cometsUsed +0 so a new tickets doc has every field
      { fieldPath: 'comets', increment: { integerValue: String(COMETS) } }, { fieldPath: 'cometsUsed', increment: { integerValue: '0' } }] } });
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
module.exports = { run, verdict, paypal, EUROS, TICKETS, COMETS };
