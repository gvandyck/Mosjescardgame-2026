/* Bench v2: your account worth per day, for the line on Home (Gandalf, 14 Dec: the line was always flat online, the
   history was never saved). One number per day, the last 30 days; the caller only records complete numbers.
   Online: benchWorth/{uid} { days: { 'YYYY-MM-DD': total } }, only you read and write it (firestore.rules), live, so
   phone and PC draw the same line. ?local: in the save (me.worthLog).
   MosjesWorthLog: list() → [[day, total]] oldest first · week() → the same, only the last 7 days · record(total) · follow(fn) = call fn when the history comes in
   or changes (returns the stop function). */
(function (global, Save) {
  'use strict';
  const KEEP = 30;
  const today = () => new Date().toLocaleDateString('en-CA');
  const cloud = () => !!(Save.mode === 'cloud' && Save.cloud && Save.cloud.api() && Save.cloud.uid());
  const ref = () => { const a = Save.cloud.api(); return a.fs.doc(a.db, 'benchWorth', Save.cloud.uid()); };
  const fns = new Set();
  let days = null, forUid = null, stop = null, tried = null;   // days: null until the database answered

  function listen() {
    const uid = Save.cloud.uid();
    if (forUid === uid) return;
    if (stop) stop();
    forUid = uid; days = null;
    stop = Save.cloud.api().fs.onSnapshot(ref(), (s) => {
      days = (s.exists() && s.data().days) || {};
      fns.forEach((fn) => fn());
    }, (e) => { console.warn('[worth] history not readable', e); forUid = null; });
  }

  function list() {
    if (!cloud()) return (Save.me().worthLog || []).slice();
    listen();
    return Object.keys(days || {}).sort().map((d) => [d, days[d]]);
  }

  /* The last 7 days up to today (Gandalf, 30 Dec: "do this per week for now"). No number on the day a week ago: the last
     one before it is what the account was worth then. A shorter history starts at its first day. */
  function week() {
    const from = new Date(Date.parse(today()) - 7 * 86400000).toISOString().slice(0, 10), log = list();
    const inside = log.filter((x) => x[0] >= from), before = log.filter((x) => x[0] < from).pop();
    return before && !(inside[0] && inside[0][0] === from) ? [[from, before[1]]].concat(inside) : inside;
  }

  function recordLocal(total, day) {
    const log = list(), last = log[log.length - 1];
    if (last && last[0] === day) { if (last[1] === total) return; log[log.length - 1] = [day, total]; } else log.push([day, total]);
    Save.changeMe((p) => { p.worthLog = log.slice(-KEEP); });
  }

  /* Only today's day is written (merged into the document), so another device's days are never overwritten. */
  function record(total) {
    const day = today();
    if (!cloud()) { recordLocal(total, day); return; }
    listen();
    if (!days || days[day] === total) return;
    const sig = forUid + day + total;
    if (sig === tried) return;   // a refused write comes back as a change: don't send it again and again
    tried = sig;
    const fs = Save.cloud.api().fs, change = { [day]: total };
    Object.keys(days).filter((d) => d !== day).sort().slice(0, -(KEEP - 1)).forEach((d) => { change[d] = fs.deleteField(); });
    fs.setDoc(ref(), { days: change }, { merge: true }).catch((e) => console.warn('[worth] history not saved', e));
  }

  function follow(fn) {
    if (cloud()) listen();
    fns.add(fn);
    return () => fns.delete(fn);
  }

  global.MosjesWorthLog = { list, week, record, follow };
})(window, window.MosjesSave);
