// Our own Firebase usage check and brake (Gandalf, 21 Dec 2026: "i dont trust firebases alerts, i want our OWN"; "max
// spending per day ... admin gets popup 'do you want to pay as you go?'"). Run every 15 minutes by
// .github/workflows/bench-usage-watch.yml (on main; it checks out bench-live).
// It asks Google Cloud Monitoring for the real read/write/delete counts (last 12 hours, and today: the Pacific day, when the
// free amounts start again) and then:
//  - near the free limit (limits.cjs verdict): a warning, once a day;
//  - past the free day (limits.over): the BRAKE. The game closes for players (site/status closed, until the next free day,
//    with brake: true so a break Gandalf set by hand is never touched) and the admin is asked "pay as you go?" (site/usage.ask).
//    His Yes (site/brake, written by his game) reopens it at the next run, up to one more step (limits.EXTRA); then it asks again.
// Every new event (warning, brake, or the check failing) FAILS the run once, so GitHub emails Gandalf, and goes to his phone.
// Secrets: FIREBASE_SERVICE_ACCOUNT (+ role Monitoring Viewer, needs Blaze), VAPID_PRIVATE_KEY (phone, optional).
// THE REPO IS PUBLIC, so are these logs: counts and error codes only. Setup: docs/proto-bench-v2/USAGE-WATCH.md.
'use strict';
const Push = require('../push/webpush.cjs');
const { open } = require('../push/firestore.cjs');
const Monitoring = require('./monitoring.cjs');
const { FREE, verdict, headline, over } = require('./limits.cjs');

const SUBJECT = 'https://mosjes.nl/';
const HOUR = 3600000;
const NAMES = { reads: 'Reads', writes: 'Writes', deletes: 'Deletes' };

/* The next free day: midnight Pacific time after today's. */
const nextFreeDay = (now) => Monitoring.pacificMidnight(Monitoring.pacificMidnight(now) + 25 * HOUR);
/* A break Gandalf set by hand that is on right now (an old closed: true whose time is over does not count). */
const ms = (t) => (t instanceof Date ? t.getTime() : +t || 0);
function handBreak(st, now) {
  if (st.shut === true) return true;
  return st.closed === true && st.brake !== true && now >= ms(st.from) && (st.opens == null || now < ms(st.opens));
}
const dayKey = (now) => new Date(Monitoring.pacificMidnight(now)).toISOString().slice(0, 10);

async function tellPhones(db, to, message, privateKey, post, log) {
  if (!privateKey || !to.length) return log('No phone to tell (not set up).');
  let sent = 0, failed = 0;
  for (const uid of to) {
    const doc = await db.get('benchPush/' + uid);
    for (const sub of Object.values((doc && doc.subs) || {})) {
      if (!sub || !sub.keys || !Push.trusted(sub.endpoint)) continue;
      let status = 0;
      try { status = await Push.send(sub, JSON.stringify(message), privateKey, SUBJECT, post); } catch (e) { status = 0; }
      if (status >= 200 && status < 300) sent += 1; else failed += 1;
    }
  }
  log('Phone messages: sent ' + sent + ', failed ' + failed + '.');
}

/* count(kind, from, to) → numbers; db = tools/push/firestore.cjs. → { verdict, events: ['near' | 'brake' | 'reopen'] } */
async function run({ db, count, privateKey, now, log, post }) {
  const kinds = ['reads', 'writes', 'deletes'], last12 = {}, today = {}, midnight = Monitoring.pacificMidnight(now), day = dayKey(now);
  for (const k of kinds) {
    last12[k] = await count(k, now - 12 * HOUR, now);
    today[k] = await count(k, midnight, now);
  }
  const v = verdict(last12, today);
  const state = (await db.get('pushState/usage')) || {}, mine = state.day === day ? state : { day };
  const answer = (await db.get('site/brake')) || {}, yes = answer.day === day && answer.allow === true ? (answer.level | 0) : 0;
  const status = (await db.get('site/status')) || {}, byUs = status.brake === true && status.closed === true;
  const past = over(today, yes), events = [];

  if (past.length && !byUs) {
    if (!handBreak(status, now)) {   // never over a break Gandalf set himself
      await db.merge('site/status', { closed: true, from: new Date(now), opens: new Date(nextFreeDay(now)), brake: true });
      events.push('brake');
    }
  } else if (!past.length && byUs) {
    await db.merge('site/status', { closed: false, brake: false });   // his Yes, or a new free day
    events.push('reopen');
  }
  if (v.alert && !mine.warned) events.push('near');

  const brakeTitle = NAMES[past[0]] + ' passed the ' + (yes ? 'amount you allowed' : 'free amount') + ' for today: the game is closed for players';
  const title = past.length ? brakeTitle : headline(v);
  log(title + '.');
  v.lines.forEach((l) => log('  ' + l));
  if (events.length) log('Events: ' + events.join(', ') + '.');
  await db.set('site/usage', { at: now, day, alert: v.alert || past.length > 0, title, lines: v.lines,
    today, free: FREE,   // the counter in the admin's menu (js/app/me-admin.js)
    ask: past.length ? { day, level: yes + 1, opens: nextFreeDay(now) } : null });
  await db.set('pushState/usage', { to: state.to || [], day, warned: !!(mine.warned || v.alert), mailedAt: state.mailedAt || 0 });

  const loud = events.filter((e) => e !== 'reopen');
  if (loud.length) {
    const body = loud.indexOf('brake') >= 0 ? 'Open the game to choose: pay as you go, or stay closed until 09:00.' : v.lines.filter((l) => l[0] === '⚠').join('\n').replace(/⚠ /g, '');
    await tellPhones(db, state.to || [], { title: '⚠ ' + title, body }, privateKey, post, log);
  }
  return { verdict: v, events: loud, title };
}

const plainJson = (s) => { try { return JSON.parse(s); } catch (e) { return null; } };

async function main() {
  const key = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!key) { console.log('::error::Not set up yet: the secret FIREBASE_SERVICE_ACCOUNT is missing.'); process.exit(1); }
  const account = plainJson(key);   // never let a parse error print a piece of the key
  if (!account || !account.private_key) throw Object.assign(new Error('bad key'), { code: 'service-account-unreadable' });
  const db = await open(account), now = Date.now();
  let r;
  try {
    r = await run({ db, count: await Monitoring.open(account), privateKey: (process.env.VAPID_PRIVATE_KEY || '').trim(), now, log: (t) => console.log(t) });
  } catch (e) {
    /* The check can't see: one email per 6 hours, not one every 15 minutes. */
    const s = (await db.get('pushState/usage').catch(() => null)) || {}, code = e && (e.code || e.name);
    if (now - (s.mailedAt || 0) < 6 * HOUR) return console.log('The usage check could not run: ' + code + ' (already emailed).');
    await db.merge('pushState/usage', { mailedAt: now }).catch(() => null);
    console.log('::error::The usage check could not run: ' + code);
    process.exit(1);
  }
  if (r.events.length) { console.log('::error::' + r.title); process.exit(1); }   // a failed run: GitHub emails Gandalf
}

if (require.main === module) {
  main().catch((e) => { console.log('::error::The usage check could not run: ' + (e && (e.code || e.name))); process.exit(1); });
}
module.exports = { run, nextFreeDay, dayKey };
