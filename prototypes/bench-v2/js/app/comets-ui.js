/* Bench v2: the screens of the Comets boost (Gandalf, 22 Dec 2026; rules and count: js/app/comets.js). Looks: css/comets-ui.css.
   One spliff = comets on one of your slabs at a time; you can move them whenever you like.
   - check(): "You got a Comets boost" → Pick a slab / Later. Shown once per new boost; the spliff screen calls it when a
     payment was confirmed, and the game calls it once after it opens (a payment is confirmed up to 15 minutes later).
   - open(): the picker of your own slabs (Sort and Show rows like the Vault) → on, and the slab opens.
   - The row on the Slab Vault while comets are free (row + mount).
   - Slab Studio has them as its second option, under the case colours: pick Comets or No comets, see it on the slab,
     then put them on, move them here from another slab, or take them off.
   All pop-ups are the shared MosjesConfirm. MosjesCometsUI: check(opts), open(slabId), row(), mount(el), studio(slab), shown(slab), forget(), click(ev, slab, redraw). */
(function (global, Shell, Save) {
  'use strict';
  const C = () => global.MosjesComets, S = () => global.MosjesSlabs, Ask = (o) => global.MosjesConfirm.open(o), esc = Shell.esc;
  const SEEN = 'mosjes.bench.comets.seen.';
  const word = (n) => n + ' Comets boost' + (n === 1 ? '' : 's');
  const cardName = (s) => { const d = global.MosjesEngine.defs[s.cardId]; return d ? d.name : ''; };

  /* The boosts this player was already told about (on this device). */
  const key = () => SEEN + ((Save.me() || {}).id || 'me');
  const told = () => { try { return +global.localStorage.getItem(key()) || 0; } catch (e) { return 0; } };
  const tell = (n) => { try { global.localStorage.setItem(key(), String(n)); } catch (e) { /* private mode */ } };

  function toast(text) {
    const t = document.getElementById('toast');
    if (t) { t.textContent = text; t.hidden = false; setTimeout(() => { t.hidden = true; }, 5000); }
  }

  /* ---------- pick a slab ---------- */
  /* Easy to find one slab among many (Gandalf, 22 Dec: "a row of filter/sorts in this pop-up ... just like vault"): the
     Vault's Sort row (New, #, Value, Rarity, Grade; a second tap turns it round) and its Show row (one finish, 10s only).
     The choice is the picker's own: the Vault keeps its own. */
  const CS = () => global.MosjesCollSort, VF = () => global.MosjesVaultFilter;
  const isTen = (s) => +s.grade >= 10;
  const chip = (attr, label, n, on) => '<button class="chip' + (on ? ' on' : '') + '" ' + attr + ' aria-pressed="' + on + '">' + label + ' <small class="vf-n">' + n + '</small></button>';
  function showRow(list, st) {
    const fin = VF().finOf, have = VF().FINS.filter((x) => list.some((s) => fin(s) === x)), tens = list.filter(isTen).length, names = global.MosjesCopies.NAMES;
    if (have.length < 2 && !tens) return '';
    return '<div class="coll-sort cmt-show" role="group" aria-label="Show"><span>Show</span>' +
      (have.length > 1 ? chip('data-cmt-fin=""', 'All', list.length, !st.fin) + have.map((x) => chip('data-cmt-fin="' + x + '"', names[x], list.filter((s) => fin(s) === x).length, st.fin === x)).join('') : '') +
      (tens ? chip('data-cmt-ten', '10s only', tens, st.ten) : '') + '</div>';
  }
  function pickBody(list, st) {
    const some = list.filter((s) => (!st.fin || VF().finOf(s) === st.fin) && (!st.ten || isTen(s)));
    return (list.length > 1 ? CS().bar(CS().SLAB_SORTS, st.sort, st.turned) + showRow(list, st) : '') +
      '<div class="pf-pick-grid cmt-grid">' + CS().orderSlabs(some, st.sort, st.turned).map((s) => {
        const on = s.id === st.id;
        return '<button class="pf-pick-one' + (on ? ' on' : '') + '" data-cmt-pick="' + esc(s.id) + '" aria-pressed="' + on + '" aria-label="' + esc(cardName(s) + ', grade ' + s.grade) + '">' +
          S().slab(s, { width: 'var(--cmt-pick)' }) + '<span class="cmt-name">' + esc(cardName(s)) + '</span></button>';
      }).join('') + '</div>';
  }
  const pickState = { sort: 'new', turned: false, fin: '', ten: false, id: null };
  async function pick() {
    const p = Save.me(), list = C().free(p), hidden = p.slabs.length - list.length, st = pickState;
    st.id = null;
    if (st.fin && !list.some((s) => VF().finOf(s) === st.fin)) st.fin = '';
    const yes = await Ask({ title: 'Pick a slab for your comets', ok: 'Next', cancel: 'Later',
      html: '<p class="cmt-how">Two comets fly round the card, on top of its foil.</p><div class="cmt-body">' + pickBody(list, st) + '</div>' +
        (hidden ? '<p class="cmt-note">A slab that is for sale or already has comets is not in this list. You can move the comets later, in Slab Studio.</p>' : ''),
      onOpen: (el) => {
        el.classList.add('cmt-pop', 'cmt-picker');
        const next = el.querySelector('[data-c=yes]'), body = el.querySelector('.cmt-body');
        next.disabled = true;
        const redraw = (focus) => { body.innerHTML = pickBody(list, st); const f = focus && body.querySelector(focus); if (f) f.focus({ preventScroll: true }); };
        body.addEventListener('click', (ev) => {
          const b = ev.target.closest('[data-cmt-pick],[data-sort],[data-cmt-fin],[data-cmt-ten]');
          if (!b) return;
          ev.stopPropagation();
          if (b.dataset.sort) { st.turned = CS().next(b.dataset.sort, st.sort, st.turned); st.sort = b.dataset.sort; return redraw('[data-sort="' + st.sort + '"]'); }
          if (b.dataset.cmtFin != null) { st.fin = b.dataset.cmtFin; return redraw('[data-cmt-fin="' + st.fin + '"]'); }
          if (b.hasAttribute('data-cmt-ten')) { st.ten = !st.ten; return redraw('[data-cmt-ten]'); }
          st.id = b.dataset.cmtPick;
          body.querySelectorAll('[data-cmt-pick]').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
          next.disabled = false;
        });
      } });
    return yes ? st.id : null;
  }
  async function put(s, move) {
    const r = await C().place(s.id, move);
    if (r.error) { toast(r.error); return false; }
    if (global.MosjesSfx && global.MosjesSfx.cash) global.MosjesSfx.cash();
    toast('The comets are on your ' + cardName(s) + '.');
    if (['slab-studio', 'slab'].indexOf(Shell.current()) < 0) S().open(s.id);   // those two draw themselves again (click)
    return true;
  }
  /* The picker → on. Nothing to confirm: you can move them again whenever you like. */
  async function open() {
    if (!(await C().load())) { toast('You have no Comets boost to place.'); return false; }
    const id = await pick(), s = id && Save.me().slabs.find((x) => x.id === id);
    if (!s) return false;
    if (C().why(s)) { toast(C().why(s)); return false; }
    return put(s);
  }

  /* ---------- the message ---------- */
  async function check(opts) {
    const n = await C().load(true);
    if (!n || !Save.me() || global.MosjesConfirm.isOpen()) return false;
    if (C().got() <= told() && !(opts && opts.again)) return false;
    tell(C().got() || 0);
    document.querySelectorAll('[data-cmt-row]').forEach(fill);
    const any = C().free(Save.me()).length > 0;
    const yes = await Ask({ title: 'You got a Comets boost', ok: any ? 'Pick a slab' : 'OK', cancel: 'Later',
      html: '<p class="cmt-how">Thank you for the spliff. Two comets fly round one of your slabs, on top of its foil. You can move them to another slab whenever you like.</p>' +
        '<p class="cmt-note">' + (any ? 'No rush: you find them in the Slab Vault and in Slab Studio.' : 'You have no slab for it yet. It waits for you in the Slab Vault until you do.') + '</p>',
      onOpen: (el) => { el.classList.add('cmt-pop'); if (!any) el.querySelector('[data-c=no]').hidden = true; } });
    return yes && any ? open() : false;
  }

  /* ---------- Slab Vault: the row while a boost waits ---------- */
  const row = () => '<div class="cmt-row" data-cmt-row hidden></div>';
  function fill(box) {
    const n = C().left();
    box.hidden = !n;
    box.innerHTML = n ? '<p class="cmt-have"><span class="cmt-num">' + n + '</span><span class="cmt-label">' + esc(word(n).replace(/^\d+ /, '')) + ' to place</span></p>' +
      '<button class="btn" data-cmt-open>Pick a slab</button>' : '';
  }
  function mount(el) {
    const box = el.querySelector('[data-cmt-row]');
    if (!box) return;
    C().load().then(() => { if (box.isConnected) fill(box); });
    box.onclick = (ev) => { if (ev.target.closest('[data-cmt-open]')) { ev.stopPropagation(); open(); } };
  }

  /* ---------- Slab Studio: put them on this slab, or take them off ---------- */
  /* The Studio's second option (Gandalf, 22 Dec: "add a second option with Comets ... so you can have Gold slab + comet,
     or Midnight black + comet"): its own row under the case colours, always there and apart from the case. Pick one to
     see it on the big slab; the button under the row does it: put them on, move them here from the slab that has them, or
     take them off (they are free for another slab then). No boost → where one comes from. */
  let picked = null;   // { id, on }: what the row shows for the slab in the Studio, until it is done or you leave
  const hasIt = (s) => global.MosjesSlabExtras.read(s).comets;
  const shown = (s) => (picked && s && picked.id === s.id ? picked.on : hasIt(s));
  function option(s, on, name, sub) {
    const sel = shown(s) === on;
    return '<button class="studio-swatch' + (sel ? ' on' : '') + '" data-cmt-opt="' + (on ? 'on' : 'off') + '" aria-pressed="' + sel + '">' +
      '<i class="k-comets' + (on ? '' : ' none') + '" aria-hidden="true"></i><span>' + name + '</span><small>' + sub + '</small></button>';
  }
  function studio(s) {
    const has = hasIt(s), n = C().left(), got = C().got(), want = shown(s), Sp = global.MosjesSpliff;
    const from = !n && got ? C().worn(Save.me())[0] : null;   // none free: where they would come from
    const row = '<div class="glass studio-swatches cmt-opts" role="group" aria-label="Comets">' +
      option(s, false, 'No comets', has ? '' : 'Now') + option(s, true, 'Comets', has ? 'Now' : n ? esc(n + ' free') : from ? 'Move here' : '🌿 spliff') + '</div>';
    const act = want === has ? ''
      : !want ? '<button class="btn big" data-cmt="off">Take the comets off</button>'
        : n ? '<button class="btn primary big" data-cmt="on">Put the comets on</button>'
          : from ? '<button class="btn primary big" data-cmt="move">Move the comets here</button><p class="studio-note cmt-get">They come off your ' + esc(cardName(from)) + '.</p>'
            : '<p class="studio-note cmt-get">You get one Comets boost with every spliff: comets on one of your slabs, and you can move them whenever you like.</p>' +
              (Sp && Sp.on() ? '<button class="btn big" data-cmt="spliff">🌿 Buy me a spliff</button>' : '');
    return '<section class="cmt-studio" aria-label="Comets">' + row + act + '</section>';
  }
  function takeOff(s) {
    const r = C().remove(s.id);
    toast(r.error || 'The comets are off. You can put them on another slab.');
    return !r.error;
  }
  /* A tap in Slab Studio. true = it was ours. */
  function click(ev, slab, redraw) {
    const o = ev.target.closest('[data-cmt-opt]');
    if (o && slab) { picked = { id: slab.id, on: o.dataset.cmtOpt === 'on' }; redraw('[data-cmt-opt="' + o.dataset.cmtOpt + '"]'); return true; }
    const b = ev.target.closest('[data-cmt]');
    if (!b || !slab) return false;
    const what = b.dataset.cmt;
    if (what === 'spliff') { global.MosjesSpliff.open(); return true; }
    Promise.resolve(what === 'off' ? takeOff(slab) : put(slab, what === 'move')).then((done) => { if (done) { picked = null; redraw('[data-cmt-opt].on'); } });
    return true;
  }

  /* Once after the game opens, on a quiet screen: a boost may have come in while you were away. Online only where a
     spliff can be bought (one small read); on this device always. */
  let looked = false;
  function look() {
    if (looked || !Save.current() || ['dashboard', 'slabs', 'collection', 'profile'].indexOf(Shell.current()) < 0) return;
    if (Save.mode === 'cloud' && !(global.MosjesSpliff && global.MosjesSpliff.on())) return;
    looked = true;
    check();
  }
  global.addEventListener('hashchange', () => setTimeout(look, 600));
  global.addEventListener('load', () => setTimeout(look, 1200));

  global.MosjesCometsUI = { check, open, row, mount, studio, shown, forget: () => { picked = null; }, click };
})(window, window.Shell, window.MosjesSave);
