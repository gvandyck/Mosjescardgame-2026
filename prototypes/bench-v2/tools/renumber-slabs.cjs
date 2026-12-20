/* Bench v2: the once-only renumber of old slabs (Gandalf, 8 Dec 2026): a unique cert for every slab ever made, and a "No."
   for every old 10 without one. What changes: tools/renumber-plan.cjs. Browsers can't do this (they may not change a slab on
   the shelf), so it runs here with your own `firebase login`, like tools/firestore-backup.cjs.

     node tools/renumber-slabs.cjs          dry run: reads, says what it would change, writes nothing
     node tools/renumber-slabs.cjs --yes    does it (only while the game is shut: site/status.shut = true)

   Order: deploy firestore.rules → shut the game → back up (firestore-backup.cjs) → this with --yes → publish the new game →
   open the game. A second run changes nothing. With FIRESTORE_EMULATOR_HOST set it works on the emulator (the tests). */
'use strict';
const { plan } = require('./renumber-plan.cjs');
const { connect } = require('./firestore-backup.cjs');

const EMULATOR = process.env.FIRESTORE_EMULATOR_HOST;
const PROJECT = EMULATOR ? process.env.GCLOUD_PROJECT || 'demo-mosjes-bench' : 'mosjes-bench';
const ROOT = `projects/${PROJECT}/databases/(default)/documents`;

/* The same two calls as firebase-tools' client, for the emulator. */
function emulator() {
  const call = async (url, init) => {
    const r = await fetch(`http://${EMULATOR}/v1/${url}`, Object.assign({ headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' } }, init));
    const body = await r.json();
    if (!r.ok) throw new Error(JSON.stringify(body));
    return { body };
  };
  return { get: (url, o) => call(url + '?' + new URLSearchParams((o && o.queryParams) || {})), post: (url, data) => call(url, { method: 'POST', body: JSON.stringify(data) }) };
}

/* The database's typed values → plain ones, for the plan. The writes keep the typed form: only what changes is touched. */
const plain = (v) => ('mapValue' in v ? fields(v.mapValue.fields) : 'arrayValue' in v ? (v.arrayValue.values || []).map(plain)
  : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? Number(v.doubleValue) : 'booleanValue' in v ? v.booleanValue
  : 'nullValue' in v ? null : v.stringValue !== undefined ? v.stringValue : v.timestampValue);
const fields = (f) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, plain(v)]));
const int = (n) => ({ integerValue: String(n) });

async function list(api, col) {
  const out = [];
  let pageToken;
  do {
    const queryParams = { pageSize: 300 };
    if (pageToken) queryParams.pageToken = pageToken;
    const r = await api.get(`${ROOT}/${col}`, { queryParams });
    out.push(...(r.body.documents || []));
    pageToken = r.body.nextPageToken;
  } while (pageToken);
  return out;
}
async function some(api, paths) {
  const out = [];
  for (let i = 0; i < paths.length; i += 100) {
    const r = await api.post(`${ROOT}:batchGet`, { documents: paths.slice(i, i + 100).map((p) => `${ROOT}/${p}`) });
    out.push(...r.body.filter((x) => x.found).map((x) => x.found));
  }
  return out;
}

async function read(api) {
  const raw = new Map(), keep = (col, docs) => docs.map((d) => {
    const id = d.name.split('/').pop();
    raw.set(col + '/' + id, d);
    return { id, data: fields(d.fields) };
  });
  const db = {};
  for (const [name, col] of [['players', 'players'], ['stock', 'stock'], ['listings', 'listings'], ['profiles', 'benchProfiles'], ['toppers', 'toppers']]) {
    db[name] = keep(col, await list(api, col));
  }
  // only the sale rows an open "Undo" could still use
  const refs = db.players.flatMap((p) => (p.data.slabs || []).filter((s) => s.undo && s.undo.back).map((s) => 'sales/S' + s.undo.ref));
  db.sales = keep('sales', await some(api, refs)).filter((s) => s.data.shelf);
  db.certs = (keep('market', await some(api, ['market/certs']))[0] || {}).data || null;
  db.site = (keep('site', await some(api, ['site/status']))[0] || {}).data || {};
  return { db, raw };
}

/* The plan's changes as database writes. Each one is refused if its document changed since it was read. */
function writes(raw, p) {
  const docs = new Map();
  p.changes.forEach((c) => {
    const key = c.col + '/' + c.id;
    if (!docs.has(key)) docs.set(key, { doc: raw.get(key), fields: structuredClone(raw.get(key).fields), mask: new Set() });
    const d = docs.get(key);
    let node = { mapValue: { fields: d.fields } };
    c.path.forEach((k) => { node = typeof k === 'number' ? node.arrayValue.values[k] : node.mapValue.fields[k]; });
    const set = (k, v) => { node.mapValue.fields[k] = v; d.mask.add(c.path.length ? c.path[0] : k); };
    if (c.cert !== undefined) set('cert', int(c.cert));
    if (c.no !== undefined) {
      if (c.col === 'benchProfiles') set('no', int(c.no));
      else set('topper', { mapValue: { fields: { no: int(c.no), of: int(c.no) } } });
    }
  });
  const unchanged = (key) => (raw.has(key) ? { updateTime: raw.get(key).updateTime } : { exists: false });
  const out = Array.from(docs.values(), (d) => ({
    update: { name: d.doc.name, fields: Object.fromEntries(Array.from(d.mask, (k) => [k, d.fields[k]])) },
    updateMask: { fieldPaths: Array.from(d.mask) }, currentDocument: { updateTime: d.doc.updateTime } }));
  Object.entries(p.toppers).forEach(([key, t]) => out.push({
    update: { name: `${ROOT}/toppers/${key}`, fields: { finish: { stringValue: t.finish }, list: { arrayValue: { values: t.list.map((x) => ({ stringValue: x })) } } } },
    currentDocument: unchanged('toppers/' + key) }));
  // last: the mark that the first run is done
  if (p.certs) out.push({ update: { name: `${ROOT}/market/certs`, fields: { n: int(p.certs.n), renumberedAt: int(p.certs.renumberedAt) } }, currentDocument: unchanged('market/certs') });
  return out;
}

function show(r, count) {
  console.log(`Project ${PROJECT}${EMULATOR ? ' (emulator)' : ''} · ${r.firstRun ? 'first run: every slab is numbered from 1, oldest first' : 'already renumbered: only what is missing or double'}`);
  console.log(`Slabs: ${r.slabs} (${Object.entries(r.byPlace).map(([k, v]) => `${v} ${k}`).join(', ') || 'none'})`);
  console.log(`Share their cert with another slab now: ${r.sharingACert}. Get a new cert: ${r.newCerts}. The counter ends at ${r.counter}.`);
  r.players.forEach((p) =>console.log(`  ${p.name}: ${p.slabs} slabs, ${p.newCerts} new certs`));
  console.log(`10s that get a No.: ${r.numbered.length}`);
  r.numbered.slice().sort((a, b) => (a.cardId + a.finish).localeCompare(b.cardId + b.finish) || a.no - b.no)
    .forEach((x) => console.log(`  ${x.cardId} ${x.finish} No. ${x.no} · ${x.made ? new Date(x.made).toISOString().slice(0, 10) : 'date unknown'}`));
  console.log(`Documents to write: ${count}`);
}

async function main(yes) {
  const api = EMULATOR ? emulator() : await connect();
  const { db, raw } = await read(api);
  const p = plan(db, Date.now()), w = writes(raw, p);
  show(p.report, w.length);
  if (!w.length) return console.log('Nothing to change.');
  if (!yes) return console.log('Dry run: nothing changed. Add --yes to do it.');
  if (db.site.shut !== true) throw new Error('The game is open. Shut it first (site/status.shut = true), back up, then run this again.');
  for (let i = 0; i < w.length; i += 400) await api.post(`${ROOT}:commit`, { writes: w.slice(i, i + 400) });
  console.log(`Done: ${w.length} documents written.`);
}

if (require.main === module) main(process.argv.includes('--yes')).catch((e) => { console.error(e.message || e); process.exit(1); });
module.exports = { read, emulator, fields, int, ROOT, PROJECT, EMULATOR };   // tools/count-pop.cjs reads the same way
