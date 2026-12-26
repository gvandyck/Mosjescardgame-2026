/* Bench v2: what friends see of your coin sinks, beside the shared profile (js/app/profile-share.js).
   Its own documents, so the profile itself stays as it is (it is close to Firestore's 1000-expression limit):
   - benchFlex/{uid} { pic, frame, picNo, sleeve, mat, banner?, case? and row? (only when you chose one), trophies {id: tier}, mos, slots, updatedAt }
   - benchFlex/{uid}/vitrine/p1..p5 { slabs: [≤3] }: showcase slabs 4-6, 7-9, 10-12, 13-15, 16 (1-3 are in the profile). One write
     per page: three slabs is what one write can check.
   updatedAt is when it was written, but while you wear a rented frame it is the start of the week you paid for: a friend's
   game then knows by itself when the rent ends (look(), 15 Dec), also when you never open the game again.
   Only written once you have p.flex, so nobody else depends on the new rules. ?local: read from the other players.
   MosjesFlexShare: summary(p), pages(p), publish(), soon(), all() → { key: summary }, get(key) → summary + { slabs: [4th…] },
   look(summary) → { pic, frame } as it is now: a frame whose rent has ended is ''. */
(function (global, Save) {
  'use strict';
  const DELAY = 3000, PAGE = 3, PAGES = 5;
  const Shop = () => global.MosjesFlexShop;
  const cloud = () => Save.mode === 'cloud' && Save.cloud && Save.cloud.api() && Save.cloud.uid();
  let timer = null, lastMain = null;
  const lastPage = {};

  const week = () => global.MosjesSinks.flex.rent.days * 24 * 3600 * 1000;
  const paidFrom = (p, frame) => { const r = frame && ((p.flex || {}).rent || {})[frame]; return r ? r.due - week() : 0; };

  /* What to draw for this player now. */
  function look(d) {
    if (!d) return {};
    const over = d.frame && Shop().rentPrice(d.frame) && !(Date.now() < (+d.updatedAt || 0) + week());
    return { pic: d.pic || '', frame: over ? '' : d.frame || '' };
  }

  const PUBLIC_TOP = 4;   // Platina: firestore.rules validCabinet allows tier 4 since 20 Dec
  function summary(p) {
    const w = Shop().worn(p), flex = p.flex || {}, own = (flex.own || {})[w.pic];
    const hide = !!(flex.trophies && flex.trophies.hideMos), tro = global.MosjesTrophies ? global.MosjesTrophies.fold(flex.trophies) : Object.assign({}, flex.trophies);   // hidden Gouden Mos: friends get no Mos
    delete tro.hideMos;
    if (global.MosjesTrophies) { const on = global.MosjesTrophies.shown(p); Object.keys(tro).forEach((k) => { if (!on.includes(k)) delete tro[k]; }); }   // friends see the same card as you
    // Never more than the database rules let friends' copies hold (firestore.rules validCabinet).
    Object.keys(tro).forEach((k) => { if (tro[k] > PUBLIC_TOP) tro[k] = PUBLIC_TOP; });
    const ban = (Shop().item(Shop().banner(p)) || {}).mat;
    const box = Shop().caseLook(p);
    return Object.assign(ban ? { banner: ban } : {}, box ? { case: box } : {}, Shop().slots(p) >= 12 && Shop().caseRow(p) ? { row: true } : {}, { pic: w.pic, frame: w.frame, picNo: (own && own.no) || 0, sleeve: w.sleeve, mat: w.mat,
      trophies: tro, mos: hide ? 0 : flex.mos || 0, slots: Shop().slots(p), updatedAt: paidFrom(p, w.frame) || Date.now() });
  }

  /* Showcase slabs 4 and on, 3 per page, drawn by the profile's own summary so both always have the same shape. */
  function pages(p) {
    const worth = (s) => global.MosjesWorth.slab(s);
    const ids = global.MosjesVitrine.list(p, worth).slice(PAGE).map((s) => s.id);
    return Array.from({ length: PAGES }, (_, i) => {
      const page = ids.slice(i * PAGE, (i + 1) * PAGE);
      return page.length ? global.MosjesShare.summary(Object.assign({}, p, { slabVault: { profile: page } })).showcase : [];
    });
  }

  /* Write a document that carries your look (also js/app/autobattle-pool.js). The online database can be behind the game: when it
     refuses a new frame, friends see your picture without it; your banner, friends see the playmat you use there; the picture of a playmat or of a new pet, your letter. The rest of the document
     still goes through. */
  async function putLook(ref, d, opts) {
    const set = Save.cloud.api().fs.setDoc;
    try { await set(ref, d, opts || {}); } catch (e) {
      if (e && e.code === 'permission-denied' && d.slots === 16) return putLook(ref, Object.assign({}, d, { slots: 12 }), opts);   // friends see 12
      if (e && e.code === 'permission-denied' && d.row) {   // friends see the last 3 slabs on the right
        const rest = Object.assign({}, d); delete rest.row;
        return putLook(ref, rest, opts);
      }
      if (e && e.code === 'permission-denied' && /^pic-(bowie|vianna|daggoe|kaketoe)/.test(d.pic || '')) {   // first, so your frame, banner and case stay
        return putLook(ref, Object.assign({}, d, { pic: '' }), opts);
      }
      if (e && e.code === 'permission-denied' && d.frame && !/^frame-(holo|confetti|wavey)$/.test(d.frame)) {
        return putLook(ref, Object.assign({}, d, { frame: '' }), opts);
      }
      if (e && e.code === 'permission-denied' && d.case) {   // friends see the black case
        const rest = Object.assign({}, d); delete rest.case;
        return putLook(ref, rest, opts);
      }
      if (e && e.code === 'permission-denied' && d.banner) {
        const rest = Object.assign({}, d); delete rest.banner;
        return putLook(ref, rest, opts);
      }
      if (!e || e.code !== 'permission-denied' || !/^pic-mat-/.test(d.pic || '')) throw e;
      await set(ref, Object.assign({}, d, { pic: '' }), opts || {});
    }
  }

  async function publish() {
    const me = Save.me();
    if (!cloud() || !me || !me.flex) return false;
    const a = Save.cloud.api(), uid = Save.cloud.uid();
    try {
      const d = summary(me), sig = uid + JSON.stringify(Object.assign({}, d, { updatedAt: paidFrom(me, d.frame) }));   // a new paid week is news
      if (sig !== lastMain) { await putLook(a.fs.doc(a.db, 'benchFlex', uid), d); lastMain = sig; }
      const list = pages(me);
      for (let i = 0; i < PAGES; i++) {
        const key = uid + '/p' + (i + 1), now = JSON.stringify(list[i]);
        const before = lastPage[key];
        if (before === now || (before === undefined && !list[i].length && d.slots <= PAGE * (i + 1))) continue;
        await a.fs.setDoc(a.fs.doc(a.db, 'benchFlex', uid, 'vitrine', 'p' + (i + 1)), { slabs: list[i] });
        lastPage[key] = now;
      }
      return true;
    } catch (e) { console.warn('[flex] publish failed', e); return false; }
  }
  const soon = () => { if (!timer) timer = global.setTimeout(() => { timer = null; publish(); }, DELAY); };

  const local = () => Save.profiles().filter((p) => p.id !== (Save.current() || {}).id).map((p) => Object.assign(Save.defaults(), p));

  /* Everyone else's, by key: for the friends list. */
  async function all() {
    try {
      const out = {};
      if (!cloud()) { local().forEach((p) => { out[p.id] = summary(p); }); return out; }
      const a = Save.cloud.api();
      (await a.fs.getDocs(a.fs.collection(a.db, 'benchFlex'))).forEach((x) => { out[x.id] = x.data(); });
      return out;
    } catch (e) { console.warn('[flex] friends did not load', e); return {}; }
  }

  /* One friend, with the showcase slabs after the first 3 (only as many as their slots). */
  async function get(key) {
    try {
      if (!cloud()) {
        const p = local().find((x) => x.id === key);
        return p ? Object.assign(summary(p), { slabs: [].concat(...pages(p)) }) : null;
      }
      const a = Save.cloud.api(), s = await a.fs.getDoc(a.fs.doc(a.db, 'benchFlex', key));
      if (!s.exists()) return null;
      const d = s.data(), snap = await a.fs.getDocs(a.fs.collection(a.db, 'benchFlex', key, 'vitrine'));
      const found = {};
      snap.forEach((x) => { found[x.id] = x.data().slabs || []; });
      return Object.assign({}, d, { slabs: [].concat(found.p1 || [], found.p2 || [], found.p3 || [], found.p4 || [], found.p5 || []).slice(0, Math.max(0, d.slots - PAGE)) });
    } catch (e) { console.warn('[flex] friend did not load', e); return null; }
  }

  global.MosjesFlexShare = { summary, look, putLook, pages, publish, soon, all, get };
  if (Save.cloud && Save.cloud.onChange) Save.cloud.onChange(soon);
})(window, window.MosjesSave);
