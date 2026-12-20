/* Bench v2: what the once-only renumber of old slabs changes (Gandalf, 8 Dec 2026). Pure: the documents in, a list of
   changes out; tools/renumber-slabs.cjs reads the database and writes them.
   - Every slab gets its own cert, oldest first: 1, 2, 3 … The copies of one slab (its listing, an undo, a showcase) get the
     same one. After that first run (market/certs.renumberedAt) only a slab without a good cert of its own gets a new one.
   - Every 10 without a "No." gets the next one of its card and version, oldest first. Numbers already given never change.
     A card still at the grader gets its No. when it is revealed, like any other.
   "Oldest" = when it was graded: a slab's id holds that moment; `at` is overwritten when a slab is bought.
   plan(db, now) → { changes: [{ col, id, path, cert?, no? }], toppers: { key: { finish, list } }, certs: { n, renumberedAt } | null, report } */
'use strict';

const FROM = Date.parse('2026-01-01'), TO = Date.parse('2028-01-01');
const finishOf = (s) => { const f = s.finish || (s.holo ? 'holo' : 'normal'); return f === 'vissa' ? 'wavey' : f; };
const listKey = (s) => s.cardId + (s.ruil ? '_ruil' : '') + '_' + (finishOf(s) === 'wavey' ? 'vissa' : finishOf(s));   // a Traded Slab: its own list (js/market/toppers.js)
const scores = (s) => { const c = s.scores || {}; return [c.centering, c.corners, c.surface, c.print].join('/'); };
const like = (s) => [s.cardId, +s.grade, finishOf(s), scores(s)].join('|');
const same = (o) => o.sid + '|' + like(o.slab);

/* The moment a slab id was made: 's' | 'b' | 'n' + Date.now().toString(36) + a few random letters. 0 = it says nothing. */
function idTime(id) {
  const m = /^[sbn]([0-9a-z]{8})[0-9a-z]{0,6}$/.exec(String(id));
  const t = m ? parseInt(m[1], 36) : 0;
  return t > FROM && t < TO ? t : 0;
}
function madeAt(o) {
  const known = [idTime(o.sid), o.slab.at, o.slab.inAt].filter((t) => t > 0);
  if (known.length) return Math.min(...known);
  const booster = /-(\d{5})$/.exec(String(o.sid));
  return booster ? booster[1] * 86400000 : 0;
}

/* Every place a slab stands. primary = a slab of its own; the others are copies that follow one. */
function places(db) {
  const primary = [], followers = [];
  const sold = new Map(db.listings.filter((l) => l.data.status === 'sold').map((l) => [l.id, l.data]));
  const add = (list, o) => { if (o.slab && o.slab.cardId) list.push(o); return o; };
  db.players.forEach(({ id, data }) => {
    const at = (kind, path, slab, extra) => Object.assign({ col: 'players', id, owner: id, kind, path, slab, sid: slab && slab.id }, extra);
    (data.slabs || []).forEach((s, i) => {
      const gone = s.listing && sold.get(s.listing);   // sold, the seller's game has not collected yet: the buyer's is the slab
      const o = at('vault', ['slabs', i], s);
      if (gone && gone.buyer !== id) add(followers, Object.assign(o, { kind: 'ghost', buyer: gone.buyer }));
      else add(primary, o);
      if (s.undo && s.undo.back) add(followers, at('undo', ['slabs', i, 'undo', 'back'], s.undo.back, { sid: s.undo.ref, parent: o }));
    });
    const queue = (kind, base, list) => (list || []).forEach((g, i) => add(primary, at(kind, base.concat(i, 'slab'), g.slab)));
    queue('queue', ['slabVault', 'grading'], (data.slabVault || {}).grading);
    ((data.recalled || {}).slabs || []).forEach((s, i) => add(primary, at('recalled', ['recalled', 'slabs', i], s)));
    queue('recalled', ['recalled', 'grading'], (data.recalled || {}).grading);
  });
  db.stock.forEach(({ id, data }) => add(primary, { col: 'stock', id, kind: 'stock', path: [], slab: data, sid: id }));
  db.listings.forEach(({ id, data }) => add(followers, { col: 'listings', id, kind: 'listing', path: ['slab'], slab: data.slab,
    sid: data.slab && data.slab.id, status: data.status, holder: data.status === 'sold' ? data.buyer : data.seller }));
  db.sales.forEach(({ id, data }) => add(followers, { col: 'sales', id, kind: 'sale', path: ['shelf'], slab: data.shelf, sid: data.ref, holder: data.buyer }));
  return { primary, followers };
}

/* Tie every copy to its slab (a copy that matches none is left as it is). */
function follow(primary, followers) {
  const by = new Map();
  primary.forEach((p) => { const k = same(p); by.set(k, (by.get(k) || []).concat(p)); });
  const find = (o, holder) => { const l = by.get(same(o)) || []; return l.find((p) => p.owner === holder) || l[0]; };
  followers.forEach((o) => {
    if (o.kind === 'undo') o.of = o.parent.of || o.parent;
    else if (o.kind === 'ghost') o.of = (by.get(same(o)) || []).find((p) => p.owner === o.buyer);
    else if (o.kind === 'sale') o.of = (by.get(same(o)) || []).find((p) => p.owner === o.holder);
    else o.of = find(o, o.holder);
    // an open listing whose slab is nowhere else: whoever buys it gets this one
    if (!o.of && o.kind === 'listing' && o.status === 'open') primary.push(o);
  });
}

/* A shared profile's showcase holds no ids: match the owner's vault, on the old cert first, each slab once. */
function showcases(db, primary) {
  const out = [];
  db.profiles.forEach(({ id, data }) => {
    const mine = primary.filter((p) => p.owner === id && p.kind === 'vault'), used = new Set();
    (data.showcase || []).forEach((x, i) => {
      const fits = mine.filter((p) => !used.has(p) && like(p.slab) === like(x));
      const of = fits.find((p) => p.slab.cert === x.cert) || fits[0];
      if (of) { used.add(of); out.push({ col: 'benchProfiles', id, kind: 'show', path: ['showcase', i], slab: x, of }); }
    });
  });
  return out;
}

function plan(db, now) {
  const { primary, followers } = places(db);
  follow(primary, followers);
  const order = (o) => [String(o.sid), o.owner || '', o.col, o.id, o.path.join('.')].join('|');
  primary.forEach((p) => { p.made = madeAt(p); });
  primary.sort((a, b) => a.made - b.made || (order(a) < order(b) ? -1 : 1));
  const shows = showcases(db, primary);   // before the certs change: it matches on the old ones

  const done = !!(db.certs && db.certs.renumberedAt);
  let n = done ? db.certs.n : 0;
  const taken = new Set();
  primary.forEach((p) => {
    const c = p.slab.cert;
    p.cert = done && Number.isInteger(c) && c >= 1 && c <= db.certs.n && !taken.has(c) ? c : ++n;
    taken.add(p.cert);
  });
  const counter = Math.max(n, (db.certs && db.certs.n) || 0);

  const lists = {}, given = {}, grown = {};
  db.toppers.forEach(({ id, data }) => { lists[id] = (data.list || data.ids || []).slice(); });
  primary.forEach((p) => {
    const no = p.slab.topper && p.slab.topper.no;
    if (no) { p.no = no; const k = listKey(p.slab); (given[k] = given[k] || new Set()).add(no); }
  });
  const numbered = [];
  primary.filter((p) => !p.no && p.slab.grade >= 10 && p.slab.cardId !== 'the-protector' && ['vault', 'stock', 'listing'].includes(p.kind)).forEach((p) => {
    const key = listKey(p.slab), list = lists[key] || (lists[key] = []), used = given[key] || (given[key] = new Set());
    let no = list.indexOf(p.sid) + 1;
    if (!no || used.has(no)) {
      do { no = list.push(String(p.sid)); } while (used.has(no));
      grown[key] = { finish: key.slice(key.lastIndexOf('_') + 1), list };
    }
    used.add(no);
    p.no = no;
    numbered.push({ cardId: p.slab.cardId, finish: finishOf(p.slab), no, owner: p.owner || null, made: p.made });
  });

  const changes = [];
  primary.concat(followers.filter((o) => o.of), shows).forEach((o) => {
    const src = o.of || o, c = { col: o.col, id: o.id, path: o.path };
    if (o.slab.cert !== src.cert) c.cert = src.cert;
    const had = o.kind === 'show' ? o.slab.no : o.slab.topper && o.slab.topper.no;
    if (src.no && had !== src.no) c.no = src.no;
    if (c.cert !== undefined || c.no !== undefined) changes.push(c);
  });

  const shared = new Map();
  primary.forEach((p) => shared.set(p.slab.cert, (shared.get(p.slab.cert) || 0) + 1));
  const report = {
    firstRun: !done,
    slabs: primary.length,
    byPlace: primary.reduce((a, p) => Object.assign(a, { [p.kind]: (a[p.kind] || 0) + 1 }), {}),
    sharingACert: primary.filter((p) => shared.get(p.slab.cert) > 1).length,
    newCerts: primary.filter((p) => p.slab.cert !== p.cert).length,
    counter,
    players: db.players.map(({ id, data }) => {
      const mine = primary.filter((p) => p.owner === id);
      return { name: data.name, slabs: mine.length, newCerts: mine.filter((p) => p.slab.cert !== p.cert).length };
    }),
    numbered
  };
  const certsChange = changes.length > 0 || !done || counter !== db.certs.n || Object.keys(grown).length > 0;
  return { changes, toppers: grown, certs: certsChange ? { n: counter, renumberedAt: done ? db.certs.renumberedAt : now } : null, report };
}

module.exports = { plan, idTime, madeAt, places, follow };
