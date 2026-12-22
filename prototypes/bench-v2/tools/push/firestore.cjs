// The few Firestore calls the sender needs, over the REST API with a service account. No packages.
// FIRESTORE_EMULATOR_HOST (tests) skips the sign-in and talks to the emulator.
'use strict';
const crypto = require('node:crypto');

function value(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isSafeInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(value) } };
  if (v instanceof Date) return { timestampValue: v.toISOString() };   // a database timestamp (site/status from/opens)
  return { mapValue: { fields: fields(v) } };
}
const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, value(v)]));
function plain(v) {
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('mapValue' in v) return object(v.mapValue.fields);
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain);
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  return Object.values(v)[0];
}
const object = (f) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, plain(v)]));

async function token(account) {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000);
  const unsigned = part({ alg: 'RS256', typ: 'JWT' }) + '.' + part({ iss: account.client_email, scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const jwt = unsigned + '.' + crypto.sign('sha256', Buffer.from(unsigned), account.private_key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  if (!r.ok) throw Object.assign(new Error('sign-in refused'), { code: 'sign-in-' + r.status });
  return (await r.json()).access_token;
}

/* → { get(path), list(collection), where(collection, field, op, value), set(path, data), merge(path, data), remove(path, [field paths]) }.
   Documents come back as { id, ...fields }; get gives null when there is none. */
async function open(account) {
  const emulator = process.env.FIRESTORE_EMULATOR_HOST;
  const root = 'projects/' + account.project_id + '/databases/(default)/documents';
  const base = (emulator ? 'http://' + emulator : 'https://firestore.googleapis.com') + '/v1/';
  const auth = 'Bearer ' + (emulator ? 'owner' : await token(account));
  async function call(url, method, body, missingOk) {
    const r = await fetch(base + url, { method: method || 'GET', headers: { Authorization: auth, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(30000) });
    if (r.status === 404 && missingOk) return null;
    if (!r.ok) throw Object.assign(new Error('database call failed'), { code: 'db-' + r.status });   // never the answer: it may name a player
    return r.json();
  }
  const doc = (d) => Object.assign(object(d.fields), { id: d.name.slice(d.name.lastIndexOf('/') + 1) });
  const mask = (paths) => paths.map((p) => 'updateMask.fieldPaths=' + encodeURIComponent(p)).join('&');
  return {
    async get(path) { const d = await call(root + '/' + path, 'GET', null, true); return d ? doc(d) : null; },
    async list(collection) {
      const out = [];
      let page = '';
      do {
        const r = await call(root + '/' + collection + '?pageSize=300' + (page ? '&pageToken=' + encodeURIComponent(page) : ''));
        (r.documents || []).forEach((d) => out.push(doc(d)));
        page = r.nextPageToken || '';
      } while (page);
      return out;
    },
    async where(collection, field, op, v) {
      const r = await call(root + ':runQuery', 'POST', { structuredQuery: { from: [{ collectionId: collection }], where: { fieldFilter: { field: { fieldPath: field }, op, value: value(v) } } } });
      return r.filter((x) => x.document).map((x) => doc(x.document));
    },
    set: (path, data) => call(root + '/' + path, 'PATCH', { fields: fields(data) }),
    /* Only these fields; the rest of the document stays as it is (site/status: the brake never touches shut). */
    merge: (path, data) => call(root + '/' + path + '?' + mask(Object.keys(data)), 'PATCH', { fields: fields(data) }),
    /* Several writes at once, all or nothing (the spliff check: mark the payment done AND add the tickets). */
    commit: (writes) => call(root + ':commit', 'POST', { writes }),
    name: (path) => root + '/' + path,
    fields,
    /* Fields to take out, e.g. 'subs.`k1`'. */
    remove: (path, paths) => call(root + '/' + path + '?' + mask(paths), 'PATCH', { fields: {} })
  };
}

module.exports = { open };
