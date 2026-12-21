/* Bench v2: reference pictures on Card index notes (Gandalf, 20 Dec 2026: "so you know what to render/prompt for Midjourney").
   They go to eightytwenty.nl/mcg-refs/upload.php (tools/hosting/mcg-refs/), which only takes the owner's upload key. The key is typed
   once per device and kept here in localStorage; it is never in the page or the repo. Only the Card index (admin only) uses this. */
(function (global) {
  'use strict';
  const KEY = 'mosjes.bench.refKey';
  const URL = '/mcg-refs/upload.php';   // same site as the game (eightytwenty.nl, later mosjes.nl: both get the upload page). Older pictures keep their full eightytwenty.nl address
  const MAX = 8 * 1024 * 1024;
  const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

  const key = () => { try { return global.localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  function setKey(k) { try { if (k) global.localStorage.setItem(KEY, k); else global.localStorage.removeItem(KEY); } catch (e) { /* this visit only */ } }

  function post(form) {
    form.append('key', key());
    return global.fetch(URL, { method: 'POST', body: form, credentials: 'omit' })
      .then((r) => r.json().catch(() => ({})).then((b) => {
        if (r.status === 403) { setKey(''); throw new Error('That upload key is not right.'); }
        if (!r.ok) throw new Error(b.error ? 'Not uploaded: ' + b.error + '.' : 'Not uploaded (error ' + r.status + ').');
        return b;
      }), () => { throw new Error('No connection to the picture server.'); });
  }
  /* A picture file in, its full address out. */
  function upload(file) {
    if (!file || !TYPES.includes(file.type)) return Promise.reject(new Error('Only JPEG, PNG or WebP pictures.'));
    if (file.size > MAX) return Promise.reject(new Error('That picture is over 8 MB.'));
    const f = new FormData();
    f.append('action', 'upload'); f.append('image', file, 'ref');
    return post(f).then((b) => global.location.origin + b.path);
  }
  /* Only our own pictures: a random name in /mcg-refs/img/. */
  function remove(url) {
    const m = /\/mcg-refs\/img\/([a-f0-9]{32}\.(?:jpg|png|webp))$/.exec(url || '');
    if (!m) return Promise.resolve(false);
    const f = new FormData();
    f.append('action', 'delete'); f.append('name', m[1]);
    return post(f).then((b) => !!b.deleted, () => false);
  }

  global.MosjesCardRefs = { key, setKey, upload, remove, TYPES };
})(window);
