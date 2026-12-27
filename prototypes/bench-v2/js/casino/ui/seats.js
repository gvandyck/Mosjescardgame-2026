/* Dikke Sp*n together: the seats at the shared table, top left. Everybody puts down chips and presses Ready, one spin for all
   (who is there and when it turns: js/app/casino/table.js). create(stage, c, on) → { bets, ready, settle, open, close };
   on: chips(friend number, { spot: coins }), watch(at) = the wheel turned while you were not ready, fail(). */
(function (G) {
  'use strict';
  const K = G.MGKit, MOST = 5;                                                    // friends drawn next to you
  const FAIL = { offline: 'Sign in to play together', 'permission-denied': 'The shared table is not open yet' };

  function create(stage, c, on) {
    const box = K.el('seats'), chairs = new Map(); stage.append(box);
    let wait = null, closed = false, held = false, slots = [], latest = [], played = [], me = null, told = 0, rest = null;
    const chair = (cls, name, pic) => {
      const s = K.el('chair ' + cls), f = K.el('face'), b = K.el('', null, 'b'); b.textContent = name;
      if (pic) f.style.backgroundImage = 'url("' + pic + '")'; else f.textContent = name.slice(0, 1).toUpperCase();
      s.append(f, b, K.el('says', '', 'i')); box.append(s); return s;
    };
    const say = (s, text, cls) => { const t = s.querySelector('.says'); if (t.innerHTML !== text) t.innerHTML = text; s.classList.toggle('ready', cls === 'ready'); s.classList.toggle('won', cls === 'won'); };
    const mine = chair('me', 'You', G.MGHome.picture(G.MGHome.look().pic));
    /* A friend keeps the same colour as long as they sit there. */
    function place(list) {
      slots = slots.map((u) => (u && list.some((s) => s.uid === u) ? u : null));
      list.forEach((s) => { if (slots.includes(s.uid)) return; const free = slots.indexOf(null); if (free >= 0) slots[free] = s.uid; else if (slots.length < MOST) slots.push(s.uid); });
      chairs.forEach((e, u) => { if (!slots.includes(u)) { e.remove(); chairs.delete(u); } });
      slots.forEach((u, i) => { if (!u) return on.chips(i, {}); const s = list.find((x) => x.uid === u); if (!chairs.has(u)) chairs.set(u, chair('f' + i, s.name, G.MGHome.picture(s.pic))); });
    }
    function draw(left) {
      place(latest);
      latest.forEach((s) => { const i = slots.indexOf(s.uid); if (i < 0) return; on.chips(i, s.bets); say(chairs.get(s.uid), s.ready ? 'Ready' : Object.keys(s.bets).length ? 'Choosing' : 'At the table', s.ready ? 'ready' : ''); });
      say(mine, me && me.ready ? (left ? 'Ready, spins in ' + left : 'Ready') : left != null && latest.some((s) => s.ready) ? 'Spins in ' + left : latest.length ? '' : 'Nobody else here yet', me && me.ready ? 'ready' : '');
    }
    const table = G.MGHome.table.join({
      seats(list, my, left) { latest = list; me = my; if (!held && !closed) draw(left); },
      spin(at, counted, others) {
        if (closed) return;
        clearTimeout(rest); held = true; played = others; place(others); others.forEach((s) => { const i = slots.indexOf(s.uid); if (i >= 0) on.chips(i, s.ready ? s.bets : {}); });
        const w = wait; wait = null;
        if (w) w({ at, counted }); else on.watch(at);
      },
      fail(why) { if (closed) return; const w = wait; wait = null; if (w) w(null); on.fail(FAIL[why] || 'The table is gone, check your internet'); }
    });
    const result = (s, cost, got, name) => say(s, got ? 'Wins ' + K.num(got) + '<span> on ' + name + '</span>' : cost ? 'Loses ' + K.num(cost) : 'Watched', got ? 'won' : '');
    return {
      bets: (b) => table.bets(b),
      /* Your chips are down: the next spin, or null when it did not happen. */
      ready: (b) => new Promise((ok) => { wait = ok; table.ready(b).catch(() => { if (wait === ok) { wait = null; ok(null); } }); }),
      settle(at, name, cost, got) {
        told = Date.now(); result(mine, cost, got, name);
        played.forEach((s) => { const e = chairs.get(s.uid); if (e) result(e, s.ready ? Object.values(s.bets).reduce((a, b) => a + b, 0) : 0, s.ready ? G.MGR.roulette.pay(s.bets, at) : 0, name); });
      },
      /* A new round. Who won what stays readable for a while, also with Animations off. */
      open(b) { table.bets(b); clearTimeout(rest); rest = setTimeout(() => { held = false; }, Math.max(0, told + 4000 - Date.now())); },
      close() { closed = true; clearTimeout(rest); const w = wait; wait = null; if (w) w(null); table.leave(); for (let i = 0; i < MOST; i++) on.chips(i, {}); box.remove(); }
    };
  }
  G.MGSeats = { create, MOST };
})(window);
