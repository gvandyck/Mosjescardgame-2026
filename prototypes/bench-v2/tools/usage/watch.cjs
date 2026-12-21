// Our own Firebase usage check, every 12 hours (Gandalf, 21 Dec 2026). Run by .github/workflows/bench-usage-watch.yml (on
// main; it checks out bench-live). It asks Google Cloud Monitoring for the real read/write/delete counts of the last 12 hours
// and of today (Pacific day, when the free amounts start again) and judges them (limits.cjs: near the free limit = wrong).
// Then: site/usage { at, alert, title, lines } for the admin banner in the game (js/app/usage-watch.js); a phone message to
// the devices in pushState/usage { to: [uid] } when wrong; and a FAILED run when wrong, so GitHub emails Gandalf.
// Secrets: FIREBASE_SERVICE_ACCOUNT (+ role Monitoring Viewer), VAPID_PRIVATE_KEY (phone messages, optional).
// THE REPO IS PUBLIC, so are these logs: counts and error codes only. Setup: docs/proto-bench-v2/USAGE-WATCH.md.
'use strict';
const Push = require('../push/webpush.cjs');
const { open } = require('../push/firestore.cjs');
const Monitoring = require('./monitoring.cjs');
const { verdict, headline } = require('./limits.cjs');

const SUBJECT = 'https://eightytwenty.nl/Mosjescardgame/';
const HOUR = 3600000;

/* count(kind, from, to) → numbers; db = tools/push/firestore.cjs. → the verdict (also written to site/usage). */
async function run({ db, count, privateKey, now, log, post }) {
  const kinds = ['reads', 'writes', 'deletes'], last12 = {}, today = {}, midnight = Monitoring.pacificMidnight(now);
  for (const k of kinds) {
    last12[k] = await count(k, now - 12 * HOUR, now);
    today[k] = await count(k, midnight, now);
  }
  const v = verdict(last12, today), title = headline(v);
  log(title + '.');
  v.lines.forEach((l) => log('  ' + l));
  await db.set('site/usage', { at: now, alert: v.alert, title, lines: v.lines });

  if (!v.alert) return v;
  const to = ((await db.get('pushState/usage')) || {}).to || [];
  if (!privateKey || !to.length) { log('No phone to tell (not set up).'); return v; }
  let sent = 0, failed = 0;
  for (const uid of to) {
    const doc = await db.get('benchPush/' + uid);
    for (const sub of Object.values((doc && doc.subs) || {})) {
      if (!sub || !sub.keys || !Push.trusted(sub.endpoint)) continue;
      let status = 0;
      try { status = await Push.send(sub, JSON.stringify({ title: '⚠ ' + title, body: v.lines.filter((l) => l[0] === '⚠').join('\n').replace(/⚠ /g, '') }), privateKey, SUBJECT, post); } catch (e) { status = 0; }
      if (status >= 200 && status < 300) sent += 1; else failed += 1;
    }
  }
  log('Phone messages: sent ' + sent + ', failed ' + failed + '.');
  return v;
}

const plainJson = (s) => { try { return JSON.parse(s); } catch (e) { return null; } };

async function main() {
  const key = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!key) { console.log('::error::Not set up yet: the secret FIREBASE_SERVICE_ACCOUNT is missing.'); process.exit(1); }
  const account = plainJson(key);   // never let a parse error print a piece of the key
  if (!account || !account.private_key) throw Object.assign(new Error('bad key'), { code: 'service-account-unreadable' });
  const v = await run({ db: await open(account), count: await Monitoring.open(account), privateKey: (process.env.VAPID_PRIVATE_KEY || '').trim(),
    now: Date.now(), log: (t) => console.log(t) });
  if (v.alert) { console.log('::error::' + headline(v)); process.exit(1); }   // a failed run: GitHub emails Gandalf
}

if (require.main === module) {
  main().catch((e) => { console.log('::error::The usage check could not run: ' + (e && (e.code || e.name))); process.exit(1); });
}
module.exports = { run };
