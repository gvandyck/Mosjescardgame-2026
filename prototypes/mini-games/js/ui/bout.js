/* Knock Out on screen (rules: js/rules/bout.js). Blue is you, red is them. */
(function (G) {
  'use strict';
  const K = G.MGKit, R = G.MGR.bout, S = G.MGSound, rng = Math.random;
  const FACE = { hit: ['hit', '20'], bam: ['bam', '40'], heal: ['melk', '+20'], block: ['block', '−10'], miss: ['miss', ''] };
  const STYLE = { jeffrey: 'Steady', gandoe: 'All or nothing', tuk: 'Heals' };
  const last = { fighter: 'jeffrey' };
  let run = null;                                              // { s, price }: a fight goes on when you come back to it
  const face = (f) => { const d = K.pic(FACE[f][0], 'sym face ' + f); if (FACE[f][1]) d.append(K.el('', FACE[f][1], 'b')); return d; };

  function prizes(price) {
    const box = K.el('rules');
    [['hit', '20 damage'], ['bam', '40 damage'], ['heal', 'Heal 20 HP'], ['block', 'Take 10 less'], ['miss', 'Nothing']].forEach(([f, t]) => {
      const row = K.el('rule'); row.append(K.pic(FACE[f][0], 'mini'), K.el('', t, 'span')); box.append(row);
    });
    return box;
  }
  function mount(stage, c) {
    const wrap = K.el('ring'); stage.append(wrap);

    function choose() {
      const row = K.el('fighters');
      Object.keys(R.FIGHTERS).forEach((id) => {
        const b = K.el('fighter', null, 'button'); b.append(K.pic(id, 'card'), K.el('', K.NAMES[id].split(' (')[0], 'b'), K.el('', STYLE[id], 'span'));
        b.setAttribute('aria-pressed', id === last.fighter);
        b.onclick = () => { last.fighter = id; row.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); S.unlock(); S.play('flip'); };
        row.append(b);
      });
      wrap.replaceChildren(K.el('', 'Pick your fighter', 'h2'), row);
      c.bar({ label: 'Fight', get cost() { return c.price; }, run: () => { if (!c.pay(c.price)) return; run = { s: R.start(last.fighter, rng), price: c.price }; arena(); } });
    }

    function arena() {
      const { price } = run, f = run.s.fighter;
      const ladder = K.el('ladder'), next = K.el('threat'), rungs = R.FOES.map((x, i) => { const r = K.el('rung'); r.append(K.pic(x.id, 'dot'), K.el('', K.coin + K.num(R.potOf(f, i) * price), 'b')); ladder.append(r); return r; });
      const side = (cls) => { const d = K.el('mos ' + cls), p = K.el('pic card'), hp = K.el('hp', '<i></i><b></b>'); d.append(p, hp); return { d, p, hp }; };
      const you = side('you'), foe = side('foe'), mid = K.el('fists'), note = K.el('note'), reels = [0, 1, 2].map(() => K.el('reel'));
      reels.forEach((r, i) => { const s = K.el('strip'); s.append(face(['hit', 'bam', 'hit'][i])); r.append(s); });
      const box = K.el('reels one'); box.append(...reels); mid.append(box, note);
      foe.d.append(next); const field = K.el('field'); field.append(you.d, mid, foe.d); wrap.replaceChildren(ladder, field);
      you.p.style.backgroundImage = 'url(img/' + f + '.webp)';
      const bar = (m, hp, max) => { m.hp.firstChild.style.transform = 'scaleX(' + hp / max + ')'; m.hp.lastChild.textContent = hp; };
      const warn = () => { const on = run && run.s.state === 'fight'; next.classList.toggle('off', !on); if (on) next.innerHTML = 'Hits you next for <b>' + run.s.next + '</b>'; };
      const draw = () => {
        warn();
        const x = R.FOES[run.s.foe]; bar(you, run.s.hp, R.HP); bar(foe, run.s.foeHp, x.hp);
        foe.p.style.backgroundImage = 'url(img/' + x.id + '.webp)'; foe.d.classList.toggle('ko', !run.s.foeHp); you.d.classList.toggle('ko', !run.s.hp);
        rungs.forEach((r, i) => { r.classList.toggle('now', i === run.s.foe); r.classList.toggle('done', i < run.s.foe || (i === run.s.foe && !run.s.foeHp)); });
      };
      const float = (m, text, cls) => { const n = K.el('float ' + cls, text, 'b'); m.d.append(n); setTimeout(() => n.remove(), 1100); };
      const shake = (m, dir) => m.p.animate([{ transform: 'none' }, { transform: 'translateX(' + dir * 22 + 'px) rotate(' + dir * 3 + 'deg)' }, { transform: 'translateX(' + dir * -8 + 'px)' }, { transform: 'none' }], { duration: K.calm ? 1 : 340 });
      const lunge = (m, dir) => m.p.animate([{ transform: 'none' }, { transform: 'translateX(' + dir * 46 + 'px)' }, { transform: 'none' }], { duration: K.calm ? 1 : 300, easing: 'ease-in-out' });

      async function punch() {
        const r = R.punch(run.s, rng), before = run.s; let going;
        run.s = r.next; note.textContent = ''; box.classList.remove('triple'); S.play('whoosh');
        await c.guard(Promise.all(reels.map((el, i) => new Promise((ok) => {
          going = going || []; going.push(K.spinStrip(el, [r.faces[i]], () => G.MGR.pick(R.FIGHTERS[f].reel, rng), face, 480 + i * 230, () => { S.play('stop', i); ok(); }));
          c.hurry = () => going.forEach((g) => g.hurry());
        }))));
        c.hurry = null;
        if (r.e.triple) { box.classList.add('triple'); note.textContent = 'Three the same: double'; S.play('win', 1); await c.wait(500); }
        if (r.e.heal && before.hp < R.HP) { float(you, '+' + Math.min(r.e.heal, R.HP - before.hp), 'up'); bar(you, Math.min(R.HP, before.hp + r.e.heal), R.HP); }
        if (r.e.damage) { lunge(you, 1); await c.wait(140); float(foe, '−' + r.e.damage, 'dmg'); shake(foe, 1); S.play('hit'); bar(foe, r.next.foeHp, R.FOES[before.foe].hp); }
        await c.wait(520);
        if (r.next.state === 'won' || r.next.state === 'champion') return won();
        const foeName = K.NAMES[R.FOES[before.foe].id]; next.classList.add('now'); note.textContent = foeName + ' hits back'; await c.wait(420);
        lunge(foe, -1); await c.wait(140);
        if (r.taken) { float(you, '−' + r.taken, 'dmg'); shake(you, -1); S.play('hit'); } else { float(you, 'Blocked', 'up'); S.play('drop'); }
        bar(you, r.next.hp, R.HP);
        note.textContent = foeName + ' hit you for ' + before.next + (r.e.block ? ', you blocked ' + Math.min(before.next, r.e.block) : ''); await c.wait(650); next.classList.remove('now');
        if (r.next.state === 'lost') { draw(); S.play('lose'); note.textContent = 'Knocked out'; run = null; next.classList.add('off'); await c.wait(1300); return end(); }
        warn();
      }
      async function won() {
        const pot = run.s.pot * price; draw(); S.play('win', run.s.state === 'champion' ? 4 : 2);
        if (run.s.state === 'champion') return take();
        const next = K.NAMES[R.FOES[run.s.foe + 1].id]; note.textContent = 'Next: ' + next + ', ' + R.FOES[run.s.foe + 1].hp + ' HP';
        c.bar({ label: 'Take ' + K.coin + K.num(pot), run: () => c.round(take) }, { label: 'Fight on', run: () => { run.s = R.onward(run.s, rng); draw(); note.textContent = ''; S.play('whoosh'); fight(); } }, true);
      }
      async function take() {
        const got = run.s.pot * price; run = null; c.give(got); c.side = null; c.redraw();
        const a = K.el('amount'); mid.append(a); note.textContent = ''; await c.celebrate(got, a); await c.wait(900); end();
      }
      const end = () => { choose(); };
      const fight = () => c.bar({ label: 'Punch', run: () => c.round(punch) }, null, true);
      draw(); if (run.s.state === 'won') won(); else fight();
    }
    if (run) arena(); else choose();
  }
  G.MG.add({ id: 'knockout', name: 'Knock Out', line: 'The reels are your fists. Take the pot or fight on.', scene: 'box', back: 'box', returns: 96, prizes, mount,
    how: 'Three reels hit for you, then they hit back. Under their HP you see how hard the next hit is. Three the same counts double. Beat a Mosje to win the pot, get 20 HP back, and choose: take the coins, or risk them on the next fight.' });
})(window);
