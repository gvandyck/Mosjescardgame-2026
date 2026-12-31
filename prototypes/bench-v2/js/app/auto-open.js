/* Bench v2: #auto-open, the auto opener (Gandalf, 14 Dec 2026), for his admin account ONLY (the same check as the Card index:
   on the admin list, switched on or off). Pick a booster and tap the one big button: it is Start or Stop, always in the same
   place. It buys and opens (js/app/auto-run.js) with no animations until you stop it, the coins run out or the save is full,
   and stops by itself on what is picked under "Stop on": any card in these foils (js/app/auto-foils.js) or chosen cards (auto-cards.js); Start goes on counting. Nobody else gets the Shop button, the address
   goes back to the Shop, and there are no keyboard shortcuts. Leaving the screen stops it. Looks: css/screens/auto-open.css. */
(function (global, Shell, Save, Store, Run, Foils, Cards) {
  'use strict';
  const esc = Shell.esc;
  const PACE = 900, SHOWN = 24;
  const GUARD = 700;   // after it stops by itself the button waits, so a tap meant for Stop does not start it again
  const STOPPED = { you: 'Stopped', coins: 'Not enough coins', gone: 'No packs left', full: Store.FULL, unsaved: 'Not saved: reload the game', error: 'Something went wrong',
    nocard: 'Pick a card first', nofoil: 'Pick a foil first', elsewhere: 'Not in this booster' };
  const canSee = () => !!(global.MosjesCardIndex && global.MosjesCardIndex.canSee());
  const boosters = () => Store.data.packs.filter((p) => Store.onShelf(p) || (!p.free && (Save.me().packs[p.id] || 0) > 0))   // and what you still have of one off the shelf;
  const coin = () => global.MosjesCoin.icon('coin-s');

  let pick = 'obby-crew';   // the booster, remembered while the game is open
  let run = null, root = null, timer = null, lock = null;

  /* The door in the Shop's side column (store.js). */
  const door = () => (canSee() ? '<section class="glass ao-door"><div><b>Auto opener</b></div><a class="btn" href="#auto-open">Open</a></section>' : '');

  function keepAwake(on) {
    if (lock) { lock.release().catch(() => {}); lock = null; }
    if (on && global.navigator.wakeLock) global.navigator.wakeLock.request('screen').then((l) => { if (run && run.on) lock = l; else l.release(); }, () => {});
  }
  function halt() {
    if (timer) global.clearTimeout(timer);
    timer = null;
    if (run) run.on = false;
    keepAwake(false);
  }

  const head = () => global.MosjesHead.bar({ title: 'Auto opener', back: 'store', coins: Save.me().coins });
  const $ = (sel) => root.querySelector(sel);

  function cardHtml(c) {
    const card = Store.card(c.id), C = global.MosjesCopies;
    const name = (c.finish !== 'normal' ? C.NAMES[c.finish] + ' ' : '') + card.name;
    const gone = run.gone[c.uid];
    return '<button type="button" class="ao-card' + (gone ? ' gone' : '') + '" data-look="' + esc(c.id) + '" data-uid="' + esc(c.uid || '') + '"' + (gone ? ' disabled' : '') +
      ' aria-label="' + esc(name + ', ' + (gone || 'look closer')) + '">' +
      global.MosjesCards.renderCard(card, { art: Store.art(card.art), finish: c.finish, anim: false, condition: c.scores || null }) +
      '<span class="ao-name">' + (gone ? '<b>' + esc(gone) + '</b>' : esc(name)) + '</span></button>';
  }
  /* Tap a card: the big close-up of the pack reveal (js/app/cond-zoom.js) with the Collection's Grade and Sell buttons beside it
     (Gandalf, 26 Dec 2026). You stay here; the card then says where it went. A copy that is gone does nothing. No packs open meanwhile. */
  function look(b) {
    const CZ = global.MosjesCondZoom, list = global.MosjesCopies.list(Save.me(), b.dataset.look);
    const n = list ? list.findIndex((x) => x.uid === b.dataset.uid) : -1;
    if (!CZ || n < 0) return;
    const mine = run, left = (text) => { if (run !== mine) return; mine.gone[b.dataset.uid] = text; hit(); shelf(); paint(); };
    CZ.open(b.dataset.look, n, null, { bare: true, act: {
      sent: () => left('Sent to grading'),
      sold: (coins) => left(coins ? 'Sold for ' + global.MosjesMarketUI.num(coins) : 'For sale')
    } });
  }

  function draw() {
    const chips = boosters().map((p) => '<button type="button" class="chip" data-pack="' + esc(p.id) + '">' + esc(p.name.replace(' Booster', '')) + '<span class="ao-have"></span></button>').join('');
    const foils = Foils.LIST.map((f) => '<button type="button" class="chip" data-foil="' + f + '">' + esc(global.MosjesCopies.NAMES[f]) + '</button>').join('');
    root.innerHTML = '<div class="shell-page ao-page">' + head() +
      '<section class="glass ao-panel"><div class="pick" role="group" aria-label="Which booster">' + chips + '</div>' +
      '<div class="ao-foils"><span id="ao-stop-on">Stop on</span><div class="seg ao-seg" role="group" aria-labelledby="ao-stop-on">' +
      '<button type="button" data-stop="any">Any card</button><button type="button" data-stop="cards">Chosen cards</button></div>' +
      '<div class="pick ao-any" role="group" aria-label="Which foils">' + foils + '</div>' +
      '<div class="ao-cards"><label class="mk-search"><span aria-hidden="true">⌕</span><input type="search" data-ao-q placeholder="Add a card" aria-label="Add a card" autocomplete="off"></label>' +
      '<div class="pick ao-found"></div><ul class="ao-wants"></ul></div></div>' +
      '<button type="button" class="btn ao-go" data-do="toggle"></button>' +
      '<p class="ao-count" role="status"></p><p class="ao-note"></p><div class="ao-hit"></div></section><div class="ao-shelf"></div></div>';
    wants();
    paint();
  }
  /* Why Start would do nothing now, or ''. */
  function stuck() {
    const me = Save.me(), pk = Store.pack(pick);
    if (Save.mode === 'cloud' && Save.cloud.failed()) return 'unsaved';
    if (!Store.room(pk)) return 'full';
    if (!me.packs[pk.id] && !Store.onShelf(pk)) return 'gone';
    if (!me.packs[pk.id] && !Store.maxBuy(pk, me.coins)) return 'coins';
    return Cards.stuck(pk);
  }
  /* The chosen cards. Drawn again only when a card comes, goes, or the booster changes. */
  const wants = () => { $('.ao-wants').innerHTML = Cards.list(Store.pack(pick)); };
  const search = () => { $('.ao-found').innerHTML = Cards.found($('[data-ao-q]').value); };
  /* Before the first pack: what a tap on Start uses and costs. After that: what this visit has done. */
  function note() {
    if (run.done) return [run.spent ? run.spent + ' coins spent' : '', run.fresh ? run.fresh + ' new' : '', run.shiny ? run.shiny + ' shiny' : ''].filter(Boolean).join(' · ');
    const pk = Store.pack(pick), have = Save.me().packs[pk.id] || 0;
    return have ? have + ' unopened first' : !Store.onShelf(pk) ? '' : global.MosjesCoin.icon('coin-s') + ' ' + Store.price(pk, Run.PER_STEP) + ' for ' + Run.PER_STEP + ' packs';
  }
  /* Everything that changes is painted in place: the button is never rebuilt, so a tap on Stop can't get lost. */
  function paint(waiting) {
    const why = run.on ? '' : stuck(), go = $('[data-do=toggle]');
    go.textContent = run.on ? 'Stop' : 'Start';
    go.classList.toggle('primary', !run.on); go.classList.toggle('danger', run.on);   // Start = main button, Stop = danger
    go.disabled = !!why;
    root.querySelectorAll('[data-pack]').forEach((c) => {
      const on = c.dataset.pack === pick;
      c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); c.disabled = run.on;
      const have = Save.me().packs[c.dataset.pack] || 0;   // your unopened ones: the Shop count, per booster (Gandalf, 27 Dec 2026)
      c.querySelector('.ao-have').textContent = have ? ' ×' + have : '';
    });
    root.querySelectorAll('[data-foil]').forEach((c) => {   // also while it runs: the next pack goes by the new pick
      const on = Foils.has(c.dataset.foil);
      c.classList.toggle('on', on); c.setAttribute('aria-pressed', on);
    });
    root.querySelectorAll('[data-stop]').forEach((c) => c.setAttribute('aria-pressed', (c.dataset.stop === 'cards') === Cards.on()));
    $('.ao-any').hidden = Cards.on();
    $('.ao-cards').hidden = !Cards.on();
    root.querySelectorAll('[data-want-foil]').forEach((c) => c.setAttribute('aria-pressed', Cards.has(c.closest('[data-want]').dataset.want, c.dataset.wantFoil)));
    const reason = why || run.why;
    $('.ao-count').innerHTML = run.done + (run.done === 1 ? ' pack' : ' packs') + (reason ? '<small>' + esc(STOPPED[reason] || global.MosjesCopies.NAMES[reason] + '!') + '</small>' : '');
    $('.ao-note').innerHTML = waiting ? 'Saving…' : note();
    const b = $('.app-head [data-k=coins]');
    if (b) b.textContent = Save.me().coins;
  }

  /* ---------- run ---------- */
  function start() {
    if (!canSee() || run.on) return;
    run.on = true;
    run.why = '';
    run.hits = [];
    hit();
    keepAwake(true);
    paint();
    tick();
  }
  function stop(why) {
    halt();
    run.why = why;
    paint();
  }
  /* The cards it stopped for. */
  const hit = () => { $('.ao-hit').innerHTML = run.hits.map(cardHtml).join(''); };
  /* The shiny cards so far, best first. */
  function shelf() {
    const C = global.MosjesCopies, rank = (c) => C.rank(c.id, c.finish);
    run.cards.sort((a, b) => rank(b) - rank(a) || Store.weight(a.id) - Store.weight(b.id));
    const more = run.shiny - Math.min(SHOWN, run.cards.length);
    run.cards.length = Math.min(run.cards.length, SHOWN);
    root.querySelector('.ao-shelf').innerHTML = run.cards.map(cardHtml).join('') + (more > 0 ? '<p class="ao-more">+' + more + ' more</p>' : '');
  }

  function tick() {
    timer = null;
    if (!run || !run.on) return;
    if (!canSee()) return halt();
    if (global.MosjesCondZoom && global.MosjesCondZoom.isOpen()) { timer = global.setTimeout(tick, PACE); return; }   // you are looking at a card: wait
    const cloud = Save.mode === 'cloud' ? Save.cloud : null;
    if (cloud && cloud.failed()) return stop('unsaved');
    /* The last step's write is still going (slow or no connection): wait, never pile them up. */
    if (cloud && cloud.saving()) { paint(true); timer = global.setTimeout(tick, PACE); return; }
    const never = Cards.stuck(Store.pack(pick));   // the last chosen card was taken away while it ran
    if (never) return stop(never);
    const r = Run.step(pick, Run.PER_STEP);
    if (r.stop) return stop(r.stop);
    run.done += r.packs;
    run.spent += r.spent;
    run.fresh += r.cards.filter((c) => c.isNew).length;
    const shiny = r.cards.filter((c) => c.finish !== 'normal');
    if (shiny.length) { run.shiny += shiny.length; run.cards.push(...shiny); shelf(); }
    const hits = shiny.filter(Cards.on() ? Cards.stops : Foils.stops);
    if (hits.length) return pause(hits);
    paint();
    timer = global.setTimeout(tick, PACE);
  }
  function pause(hits) {
    const C = global.MosjesCopies;
    stop(hits.reduce((a, b) => (C.rank(b.id, b.finish) > C.rank(a.id, a.finish) ? b : a)).finish);   // "Wavey!": the best one names the stop
    run.hits = hits;
    hit();
    const go = $('[data-do=toggle]');
    go.disabled = true;
    global.setTimeout(() => { if (run && root.contains(go)) paint(); }, GUARD);
    if (global.MosjesSfx) global.MosjesSfx.flute();
  }

  function render(el) {
    halt();
    root = el;
    run = { on: false, why: '', done: 0, spent: 0, fresh: 0, shiny: 0, cards: [], hits: [], gone: {} };   // gone: uid → where that card went
    draw();
    el.oninput = (ev) => { if (ev.target.matches('[data-ao-q]')) search(); };
    el.onclick = (ev) => {
      const card = ev.target.closest('[data-look]');
      if (card) return look(card);
      const b = ev.target.closest('[data-pack], [data-foil], [data-do], [data-stop], [data-add], [data-drop], [data-want-foil]');
      if (!b || b.disabled) return;
      if (b.dataset.pack) { pick = b.dataset.pack; run.why = ''; wants(); paint(); }
      else if (b.dataset.foil) { Foils.toggle(b.dataset.foil); paint(); }
      else if (b.dataset.stop) { Cards.use(b.dataset.stop === 'cards'); paint(); }
      else if (b.dataset.add) { Cards.add(b.dataset.add); $('[data-ao-q]').value = ''; search(); wants(); paint(); }
      else if (b.dataset.wantFoil) { Cards.toggle(b.closest('[data-want]').dataset.want, b.dataset.wantFoil); paint(); }
      else if (b.hasAttribute('data-drop')) { Cards.drop(b.closest('[data-want]').dataset.want); search(); wants(); paint(); }
      else if (b.dataset.do === 'toggle') { if (run.on) stop('you'); else start(); }
    };
  }
  function leave() { halt(); run = null; root.oninput = null; }

  global.MosjesAutoOpen = { canSee, door };
  Shell.route('auto-open', { render, leave, needsPlayer: true, instead: () => (canSee() ? null : 'store') });
})(window, window.Shell, window.MosjesSave, window.MosjesStore, window.MosjesAutoRun, window.MosjesAutoFoils, window.MosjesAutoCards);
