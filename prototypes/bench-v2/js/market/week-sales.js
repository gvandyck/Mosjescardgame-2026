/* Bench v2: what every player sold this week, slabs and raw cards in one total (Gandalf, 30 Dec 2026: "should also count
   raw, just overall sales is better, and display that number (2 slabs, 200 raw)"). For Best sellers on the Market's Sales tab.
   Counts: slabs and raw cards sold to the Market, and your own sales to other players once the coins are yours.
   Online: salesWeeks/{week}_{uid} { week, name, slabs, raw, coins, at }: everyone signed in reads them, only you write yours
   (firestore.rules). ?local: weekSales in the device's market world. Counting never holds up or undoes a sale.
   MarketService.getWeekSales() → Promise<[{ id, name, slabs, raw, coins }]>, most coins first. */
(function (global, Save) {
  'use strict';
  const Local = global.LocalMarketService, Fire = global.FirestoreMarketService;
  const W = global.MosjesMarketWorld, F = global.MosjesFire;
  const week = (ms) => global.MosjesMarketTime.weekNo(ms);
  const NONE = { slabs: 0, raw: 0, coins: 0 };
  const added = (old, o) => { const x = Object.assign({}, NONE, old); ['slabs', 'raw', 'coins'].forEach((k) => { x[k] += o[k] || 0; }); return x; };
  const order = (list) => list.filter((x) => x.slabs + x.raw > 0).sort((a, b) => b.coins - a.coins);

  /* ---------- on this device ---------- */
  function mineLocal() {
    const w = W.load(), n = week(W.now());
    if (!w.weekSales || w.weekSales.week !== n) w.weekSales = { week: n, by: {} };
    return w.weekSales.by;
  }
  function countLocal(p, o) {
    if (!p) return;
    const by = mineLocal();
    by[p.id] = Object.assign(added(by[p.id], o), { name: p.name });
    W.save();
  }
  /* Run the move first; count(result) only when it went through. */
  function after(svc, name, count) {
    const move = svc && svc[name];
    if (move) svc[name] = function () { const args = arguments; return move.apply(svc, args).then((r) => { if (r && !r.error) count(r, args); return r; }); };
  }
  after(Local, 'quickSell', (r) => countLocal(Save.me(), { slabs: 1, coins: r.coins }));
  after(Local, 'sellRaw', (r) => countLocal(Save.me(), { raw: r.copies, coins: r.coins }));
  const buyListing = Local.buyListing;
  Local.buyListing = function (id) {
    const l = W.load().listings.find((x) => x.id === id), seller = l && Save.profiles().find((x) => x.id === l.seller);
    const raw = !!l && global.MosjesRawListing.isRaw(l), coins = l && l.price;
    return buyListing.call(Local, id).then((r) => { if (r && !r.error) countLocal(seller, { [raw ? 'raw' : 'slabs']: 1, coins }); return r; });
  };
  Local.getWeekSales = () => Promise.resolve(order(Object.entries(mineLocal()).map(([id, x]) => Object.assign({ id }, x))));

  /* ---------- online ---------- */
  if (!F || !Fire) return;
  async function countFire(o) {
    const p = Save.me(), uid = F.uid;
    if (!p || !uid) return;
    const n = week(F.now()), ref = F.ref('salesWeeks/' + n + '_' + uid);
    try {
      await F.fs().runTransaction(F.api().db, async (tx) => {
        const s = await tx.get(ref);
        tx.set(ref, Object.assign(added(s.exists() ? { slabs: s.data().slabs, raw: s.data().raw, coins: s.data().coins } : null, o), { week: n, name: p.name, at: F.now() }));
      });
    } catch (e) { console.warn('[week sales]', e); }
  }
  after(Fire, 'quickSell', (r) => countFire({ slabs: 1, coins: r.coins }));
  after(Fire, 'sellRaw', (r) => countFire({ raw: r.copies, coins: r.coins }));
  after(F, 'collect', (r) => countFire({ [r.raw ? 'raw' : 'slabs']: 1, coins: r.coins }));
  const sound = (x) => typeof x.name === 'string' && !!x.name && ['slabs', 'raw', 'coins'].every((k) => Number.isInteger(x[k]) && x[k] >= 0);
  Fire.getWeekSales = async function () {
    try {
      await F.start();
      const fs = F.fs(), snap = await fs.getDocs(fs.query(F.col('salesWeeks'), fs.where('week', '==', week(F.now()))));
      return order(snap.docs.map((d) => Object.assign({}, d.data(), { id: d.id.replace(/^\d+_/, '') })).filter(sound));
    } catch (e) { console.warn('[week sales] not readable', e); return []; }
  };
})(window, window.MosjesSave);
