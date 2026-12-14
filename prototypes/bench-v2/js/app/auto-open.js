/* Bench v2: #auto-open, the auto opener (Gandalf, 14 Dec 2026), for his admin account ONLY (the same check as the Card index:
   on the admin list, switched on or off). Pick a booster and a number, Start; it buys and opens (js/app/auto-run.js) with no
   animations, pauses on Confetti / Wavey / Fuzzy, and Stop ends it at once. Nobody else gets the Shop button, the address
   goes back to the Shop, and there are no keyboard shortcuts. Leaving the screen stops it. Looks: css/screens/auto-open.css. */
(function (global, Shell, Save, Store, Run) {
  'use strict';
  const esc = Shell.esc;
  const COUNTS = [10, 50, 100, 500];
  const MAX = 999, PACE = 900, SHOWN = 24;
  const STOPPED = { coins: 'Not enough coins', full: 'Save almost full: sell some cards', unsaved: 'Not saved: reload the game', error: 'Something went wrong' };
  const canSee = () => !!(global.MosjesCardIndex && global.MosjesCardIndex.canSee());
  const boosters = () => Store.data.packs.filter((p) => !p.free);
  const coin = () => global.MosjesCoin.icon('coin-s');

  let pick = { pack: 'obby-crew', count: 50 };   // remembered while the game is open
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
  const draw = (body) => { root.innerHTML = '<div class="shell-page ao-page">' + head() + body + '</div>'; };
  const coinsNow = () => { const b = root.querySelector('.app-head [data-k=coins]'); if (b) b.textContent = Save.me().coins; };

  function cardHtml(c) {
    const card = Store.card(c.id), C = global.MosjesCopies;
    return '<figure class="ao-card">' + global.MosjesCards.renderCard(card, { art: Store.art(card.art), finish: c.finish, anim: false, condition: c.scores || null }) +
      '<figcaption>' + esc((c.finish !== 'normal' ? C.NAMES[c.finish] + ' ' : '') + card.name) + '</figcaption></figure>';
  }

  /* ---------- choose ---------- */
  function setup() {
    halt();
    run = null;
    const me = Save.me();
    const chips = (kind, list) => '<div class="pick" role="group" aria-label="' + (kind === 'pack' ? 'Which booster' : 'How many packs') + '">' +
      list.map(([v, text]) => '<button type="button" class="chip' + (pick[kind] === v ? ' on' : '') + '" data-' + kind + '="' + v + '" aria-pressed="' + (pick[kind] === v) + '">' + esc(text) + '</button>').join('') + '</div>';
    draw('<section class="glass ao-panel">' + chips('pack', boosters().map((p) => [p.id, p.name.replace(' Booster', '')])) +
      chips('count', COUNTS.map((n) => [n, String(n)])) +
      '<label class="ao-own">Or type <input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" value="' + pick.count + '" aria-label="Number of packs"></label>' +
      '<p class="ao-note"></p><button type="button" class="btn primary big" data-do="start">Start</button></section>');
    note(me);
  }
  /* Under the choice: what it uses and costs, and whether the save has room for it. */
  function note(me) {
    const pk = Store.pack(pick.pack), have = me.packs[pk.id] || 0, fit = Run.room(pk);
    const price = Run.cost(pk.id, pick.count), bits = [have ? Math.min(have, pick.count) + ' unopened first' : '', price ? 'costs ' + coin() + ' ' + price : ''];
    if (fit < pick.count) bits.push(fit ? 'your save has room for ' + fit : STOPPED.full);
    root.querySelector('.ao-note').innerHTML = bits.filter(Boolean).join(' · ');
    root.querySelector('[data-do=start]').disabled = !fit || (!have && !Store.maxBuy(pk, me.coins));
  }

  /* ---------- run ---------- */
  function start() {
    if (!canSee() || (run && run.on)) return;
    run = { on: true, pack: pick.pack, target: pick.count, done: 0, spent: 0, fresh: 0, cards: [], shiny: 0 };
    draw('<section class="glass ao-panel ao-run"><p class="ao-count" role="status"></p><div class="ao-bar"><i></i></div><p class="ao-note"></p>' +
      '<div class="ao-act"></div><div class="ao-hit"></div></section><div class="ao-shelf"></div>');
    act('running');
    progress();
    keepAwake(true);
    tick();
  }
  /* The buttons are only redrawn when the state changes, never per step: a tap on Stop can't get lost. */
  function act(state) {
    root.querySelector('.ao-act').innerHTML =
      state === 'running' ? '<button type="button" class="btn primary big" data-do="stop">Stop</button>'
        : state === 'paused' ? '<button type="button" class="btn primary big" data-do="go">Go on</button><button type="button" class="btn" data-do="stop">Stop</button>'
          : '<button type="button" class="btn primary big" data-do="setup">Again</button><a class="btn" href="#collection">To collection</a>';
  }
  function progress(waiting) {
    root.querySelector('.ao-count').textContent = run.done + ' / ' + run.target;
    root.querySelector('.ao-bar i').style.width = (100 * run.done / run.target) + '%';
    root.querySelector('.ao-note').textContent = waiting ? 'Saving…'
      : [run.spent ? run.spent + ' coins spent' : '', run.fresh ? run.fresh + ' new' : '', run.shiny ? run.shiny + ' shiny' : ''].filter(Boolean).join(' · ');
    coinsNow();
  }
  /* The shiny cards so far, best first. */
  function shelf() {
    const C = global.MosjesCopies, rank = (c) => C.rank(c.id, c.finish);
    run.cards.sort((a, b) => rank(b) - rank(a) || Store.weight(a.id) - Store.weight(b.id));
    const more = run.shiny - Math.min(SHOWN, run.cards.length);
    run.cards.length = Math.min(run.cards.length, SHOWN);
    root.querySelector('.ao-shelf').innerHTML = run.cards.map(cardHtml).join('') + (more > 0 ? '<p class="ao-more">+' + more + ' more</p>' : '');
  }

  function finish(reason) {
    halt();
    progress();
    root.querySelector('.ao-hit').innerHTML = '';
    const why = reason ? STOPPED[reason] : run.done >= run.target ? 'Done' : 'Stopped';
    root.querySelector('.ao-count').insertAdjacentHTML('beforeend', '<small>' + esc(why) + '</small>');
    act('done');
  }

  function tick() {
    timer = null;
    if (!run || !run.on) return;
    if (!canSee()) return halt();
    const cloud = Save.mode === 'cloud' ? Save.cloud : null;
    if (cloud && cloud.failed()) return finish('unsaved');
    /* The last step's write is still going (slow or no connection): wait, never pile them up. */
    if (cloud && cloud.saving()) { progress(true); timer = global.setTimeout(tick, PACE); return; }
    if (run.done >= run.target) return finish();
    const r = Run.step(run.pack, run.target - run.done);
    if (r.stop) return finish(r.stop);
    run.done += r.packs;
    run.spent += r.spent;
    run.fresh += r.cards.filter((c) => c.isNew).length;
    const shiny = r.cards.filter((c) => c.finish !== 'normal');
    if (shiny.length) { run.shiny += shiny.length; run.cards.push(...shiny); shelf(); }
    progress();
    const hits = shiny.filter(Run.rare);
    if (hits.length) return pause(hits);
    if (run.done >= run.target) return finish();
    timer = global.setTimeout(tick, PACE);
  }
  function pause(hits) {
    halt();
    root.querySelector('.ao-hit').innerHTML = hits.map(cardHtml).join('');
    act('paused');
    if (global.MosjesSfx) global.MosjesSfx.flute();
  }
  function resume() {
    run.on = true;
    root.querySelector('.ao-hit').innerHTML = '';
    act('running');
    keepAwake(true);
    tick();
  }

  function render(el) {
    halt();
    root = el;
    setup();
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-pack], [data-count], [data-do]');
      if (!b || b.disabled) return;
      if (b.dataset.pack) { pick.pack = b.dataset.pack; return setup(); }
      if (b.dataset.count) { pick.count = +b.dataset.count; return setup(); }
      if (b.dataset.do === 'start') start();
      else if (b.dataset.do === 'stop') finish();
      else if (b.dataset.do === 'go') resume();
      else if (b.dataset.do === 'setup') setup();
    };
    el.oninput = (ev) => {
      const input = ev.target.closest('.ao-own input');
      if (!input) return;
      const digits = input.value.replace(/\D/g, '');
      if (digits !== input.value) input.value = digits;
      pick.count = Math.min(MAX, Math.max(1, +digits || 1));
      el.querySelectorAll('[data-count]').forEach((c) => { const on = +c.dataset.count === pick.count; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
      note(Save.me());
    };
  }
  function leave() { halt(); run = null; if (root) root.oninput = null; }

  global.MosjesAutoOpen = { canSee, door };
  Shell.route('auto-open', { render, leave, needsPlayer: true, instead: () => (canSee() ? null : 'store') });
})(window, window.Shell, window.MosjesSave, window.MosjesStore, window.MosjesAutoRun);
