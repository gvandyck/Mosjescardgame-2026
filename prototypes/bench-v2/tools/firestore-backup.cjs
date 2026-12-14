/* Bench v2: copy the whole live database to a folder on this computer, and put it back.
   Uses your own `firebase login` (project owner), so the security rules don't apply.
   The folder holds player data: keep it OUTSIDE the repo, never commit or upload it.

     node tools/firestore-backup.cjs backup  <folder>
     node tools/firestore-backup.cjs check   <folder>              (is the copy complete?)
     node tools/firestore-backup.cjs restore <folder>              (dry run: says what it would do)
     node tools/firestore-backup.cjs restore <folder> --yes        (does it)
     … --only=players,market   only these collections

   How to use it to go back: docs/proto-bench-v2/ROLLBACK-one-price.md. */
'use strict';
const fs = require('fs');
const path = require('path');

const PROJECT = 'mosjes-bench';
const ROOT = `projects/${PROJECT}/databases/(default)/documents`;
/* What a restore puts back. allowlist (who is admin) and site (open or closed) are saved but left alone. */
const RESTORE = ['players', 'marketPlayers', 'coinLedger', 'market', 'stock', 'listings', 'weeklyDeals', 'sales', 'toppers',
  'benchProfiles', 'benchDecks', 'benchSupply', 'benchWorth', 'spinPot', 'config'];

function toolsDir() {
  if (process.env.FIREBASE_TOOLS) return process.env.FIREBASE_TOOLS;
  const npx = path.join(process.env.LOCALAPPDATA || '', 'npm-cache', '_npx');
  const found = [path.join(process.env.APPDATA || '', 'npm', 'node_modules', 'firebase-tools')]
    .concat(fs.existsSync(npx) ? fs.readdirSync(npx).map((d) => path.join(npx, d, 'node_modules', 'firebase-tools')) : [])
    .filter((d) => fs.existsSync(path.join(d, 'lib', 'apiv2.js')));
  if (!found.length) throw new Error('firebase-tools not found: run  npx firebase-tools --version  once, or set FIREBASE_TOOLS.');
  return found.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
}

async function connect() {
  const lib = path.join(toolsDir(), 'lib');
  const auth = require(path.join(lib, 'auth')), options = { project: PROJECT };
  const account = auth.getGlobalDefaultAccount();   // the same sign-in `firebase` commands use
  if (account) auth.setActiveAccount(options, account);
  await require(path.join(lib, 'requireAuth')).requireAuth(options);
  const { Client } = require(path.join(lib, 'apiv2'));
  return new Client({ urlPrefix: 'https://firestore.googleapis.com', apiVersion: 'v1' });
}

async function collectionIds(api, parent) {
  const out = [];
  let pageToken;
  do {
    const r = await api.post(`${parent}:listCollectionIds`, { pageSize: 100, pageToken });
    out.push(...(r.body.collectionIds || []));
    pageToken = r.body.nextPageToken;
  } while (pageToken);
  return out;
}

/* Every document of one collection (and of its sub-collections), in the database's own typed form. */
async function documents(api, parent, id) {
  const out = [];
  let pageToken;
  do {
    const queryParams = { pageSize: 300, showMissing: 'true' };
    if (pageToken) queryParams.pageToken = pageToken;
    const r = await api.get(`${parent}/${id}`, { queryParams });
    for (const d of r.body.documents || []) {
      if (d.createTime) out.push({ name: d.name, fields: d.fields || {} });
      for (const sub of await collectionIds(api, d.name)) out.push(...await documents(api, d.name, sub));
    }
    pageToken = r.body.nextPageToken;
  } while (pageToken);
  return out;
}

async function count(api, id) {
  const r = await api.post(`${ROOT}:runAggregationQuery`, { structuredAggregationQuery: {
    structuredQuery: { from: [{ collectionId: id, allDescendants: true }] }, aggregations: [{ alias: 'n', count: {} }] } });
  return Number(r.body[0].result.aggregateFields.n.integerValue);
}

const file = (dir, id) => path.join(dir, `${id}.json`);
const saved = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'manifest.json').map((f) => f.slice(0, -5));

async function backup(api, dir) {
  if (fs.existsSync(path.join(dir, 'manifest.json'))) throw new Error('There is a backup in that folder already. Pick another one.');
  fs.mkdirSync(dir, { recursive: true });
  const manifest = { project: PROJECT, takenAt: new Date().toISOString(), collections: {} };
  for (const id of await collectionIds(api, ROOT)) {
    const docs = await documents(api, ROOT, id);
    fs.writeFileSync(file(dir, id), JSON.stringify(docs, null, 1));
    manifest.collections[id] = docs.length;
    console.log(`${id}: ${docs.length}`);
  }
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
}

async function check(api, dir) {
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const live = await collectionIds(api, ROOT);
  let bad = 0;
  for (const id of Array.from(new Set(live.concat(saved(dir))))) {
    const inFile = fs.existsSync(file(dir, id)) ? JSON.parse(fs.readFileSync(file(dir, id), 'utf8')).length : null;
    const now = live.includes(id) ? await count(api, id) : 0;
    const ok = inFile === now && inFile === manifest.collections[id];
    if (!ok) bad += 1;
    console.log(`${ok ? 'ok  ' : 'DIFF'} ${id}: backup ${inFile}, live now ${now}`);
  }
  console.log(bad ? `${bad} collection(s) differ.` : 'Complete: every collection matches.');
  process.exitCode = bad ? 1 : 0;
}

async function restore(api, dir, only, yes) {
  if (!fs.existsSync(path.join(dir, 'manifest.json'))) throw new Error('No manifest.json in that folder: not a backup.');
  const writes = [];
  for (const id of RESTORE.filter((c) => !only || only.includes(c))) {
    const old = fs.existsSync(file(dir, id)) ? JSON.parse(fs.readFileSync(file(dir, id), 'utf8')) : [];
    const keep = new Set(old.map((d) => d.name));
    const extra = (await documents(api, ROOT, id)).filter((d) => !keep.has(d.name));
    old.forEach((d) => writes.push({ update: d }));
    extra.forEach((d) => writes.push({ delete: d.name }));
    console.log(`${id}: put back ${old.length}, remove ${extra.length} made since the backup`);
  }
  if (!yes) return console.log('Dry run: nothing changed. Add --yes to do it.');
  for (let i = 0; i < writes.length; i += 200) await api.post(`${ROOT}:commit`, { writes: writes.slice(i, i + 200) });
  console.log(`Done: ${writes.length} changes.`);
}

module.exports = { connect };   // tools/renumber-slabs.cjs signs in the same way

if (require.main === module) (async () => {
  const [mode, dir, ...flags] = process.argv.slice(2);
  if (!['backup', 'check', 'restore'].includes(mode) || !dir) throw new Error('Use: backup|check|restore <folder> [--only=a,b] [--yes]');
  const full = path.resolve(dir), repo = path.resolve(__dirname, '..', '..', '..');
  if (full === repo || full.startsWith(repo + path.sep)) throw new Error('Keep the backup outside the repo.');
  const only = (flags.find((f) => f.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
  const api = await connect();
  if (mode === 'backup') await backup(api, full);
  else if (mode === 'check') await check(api, full);
  else await restore(api, full, only.length ? only : null, flags.includes('--yes'));
})().catch((e) => { console.error(e.message || e); process.exit(1); });
