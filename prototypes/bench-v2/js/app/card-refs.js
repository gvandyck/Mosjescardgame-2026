/* Bench v2: reference pictures on Card index notes (Gandalf, 20 Dec 2026: "so you know what to render/prompt for Midjourney").
   They go to eightytwenty.nl/mcg-refs/upload.php (tools/hosting/mcg-refs/), which only takes the game login of an account on the
   admin list (25 Dec 2026; before that an upload key was typed once per device). Only the Card index (admin only) uses this. */
(function (global) {
  'use strict';
  const URL = '/mcg-refs/upload.php';   // same site as the game (eightytwenty.nl, later mosjes.nl: both get the upload page). Older pictures keep their full eightytwenty.nl address
  const MAX = 8 * 1024 * 1024;
  const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

  try { global.localStorage.removeItem('mosjes.bench.refKey'); } catch (e) { /* the old upload key: nothing to wipe */ }

  /* The login of whoever is signed in now; the server decides whether it may. */
  async function login() {
    const c = global.MosjesSave.cloud, api = c && c.api && c.api();
    const t = api ? await api.idToken().catch(() => { throw new Error('No connection to check your login.'); }) : null;
    if (!t) throw new Error('Sign in to add pictures.');
    return t;
  }
  async function post(form) {
    form.append('login', await login());
    return global.fetch(URL, { method: 'POST', body: form, credentials: 'omit' })
      .then((r) => r.json().catch(() => ({})).then((b) => {
        if (r.status === 403) throw new Error('This account can\'t add pictures.');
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

  global.MosjesCardRefs = { upload, remove, TYPES };
})(window);
