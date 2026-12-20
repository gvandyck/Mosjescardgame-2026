// Counts Firestore document reads in a page, the way Google bills them (19 Dec 2026, "read less"): a test-only wrapper
// around the Firebase Firestore module. Every document a snapshot delivers (the first answer: all of them; later: the changed
// ones), every get, and every get inside a transaction is one read; an empty query answer is one read too.
// count(page) → { n, by: { path: reads }, live: listeners open now, open: { path: listeners }, w: writes, wby: { path: writes } }
// since the page loaded.
const V = '11.10.0', REAL = 'https://www.gstatic.com/firebasejs/' + V + '/firebase-firestore.js';

const WRAP = `
import * as R from '${REAL}?real';
export * from '${REAL}?real';
const c = (globalThis.__reads = globalThis.__reads || { n: 0, by: {}, live: 0, open: {}, w: 0, wby: {} });
const put = (r) => { const k = (r && r.path) || '?'; c.w++; c.wby[k] = (c.wby[k] || 0) + 1; };
const add = (k, n) => { c.n += n; c.by[k] = (c.by[k] || 0) + n; };
const name = (r) => (r && r.path) || (r && r._query && r._query.path && r._query.path.segments ? 'query:' + r._query.path.segments.join('/') : 'query:?');
export function onSnapshot(ref, ...a) {
  const i = a.findIndex((x) => typeof x === 'function');
  if (i >= 0) {
    const cb = a[i]; let first = true;
    a[i] = (s) => {
      if (!s.metadata || !s.metadata.fromCache) {
        if (typeof s.docChanges === 'function') { const n = s.docChanges().filter((d) => d.type !== 'removed').length; add(name(ref), first ? Math.max(1, n) : n); }
        else if (!s.metadata.hasPendingWrites) add(name(ref), 1);
        first = false;
      }
      return cb(s);
    };
  }
  const k = name(ref), stop = R.onSnapshot(ref, ...a);
  let on = true;
  c.live++; c.open[k] = (c.open[k] || 0) + 1;
  return () => { if (on) { on = false; c.live--; c.open[k]--; if (!c.open[k]) delete c.open[k]; } return stop(); };
}
export async function getDoc(r) { add(name(r), 1); return R.getDoc(r); }
export async function getDocFromServer(r) { add(name(r), 1); return R.getDocFromServer(r); }
export function setDoc(r, ...a) { put(r); return R.setDoc(r, ...a); }
export function updateDoc(r, ...a) { put(r); return R.updateDoc(r, ...a); }
export function deleteDoc(r) { put(r); return R.deleteDoc(r); }
export async function getDocs(q) { const s = await R.getDocs(q); add(name(q), Math.max(1, s.size)); return s; }
export function runTransaction(db, fn, o) {
  return R.runTransaction(db, (tx) => fn(new Proxy(tx, { get(t, k) {
    if (k === 'get') return (r) => { add('tx:' + name(r), 1); return t.get(r); };
    if (k === 'set' || k === 'update' || k === 'delete') return (r, ...a) => { put(r); return t[k](r, ...a); };
    const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
  } })), o);
}
`;

async function install(page) {
  await page.route(REAL, (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: WRAP }));
}
const count = (page) => page.evaluate(() => JSON.parse(JSON.stringify(globalThis.__reads || { n: 0, by: {}, live: 0, open: {} })));
export { install, count };
