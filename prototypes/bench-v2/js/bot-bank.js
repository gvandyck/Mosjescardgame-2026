/* Bench v2 bot: the abilities that work from de Bank (engine/bank-abilities.js, 25 Dec 2026). Each says what it brings now, in
   damage; the bot uses it when that is more than the Energy it costs. MosjesBot.bankMove(state, p, ability, attack) → an action or null. */
(function (B, E) {
  'use strict';
  const hpLeft = (m) => E.hpLeft(m);
  const KO = 60, ENERGY = 10;   // a Knock Out in damage (as in bot-value.js); ENERGY: an Energy nobody needs now is still worth a little
  const KEY = { 'coert-kasteluck': 'pakje-openen', 'flightsim-coert': 'checklist', 'fps-coert': 'headshot', 'binti-sharp-tongue': 'binti-brandt', 'parkour-west': 'alle-daken' };
  /* What n damage on Mosje t brings: a Knock Out now, or one together with this turn's attack. */
  function hit(s, p, t, n, att) {
    const left = hpLeft(t), front = t === s.players[E.other(p)].active;
    if (n >= left) return front && att && att.calc.ko ? 0 : left + KO;
    const sum = front && att && att.calc.total !== null && !att.calc.ko && att.calc.total + n >= left;
    return n + (sum ? KO : 0);
  }
  const cards = (s, p, n) => (s.players[p].deck.length > 8 && s.players[p].hand.length <= 7 ? n : 0);
  const foe = (s, p) => s.players[E.other(p)].active;
  const danger = (s, p) => { const a = s.players[p].active, t = B.threat(s, p, a); return Math.min(t, hpLeft(a)) + (t >= hpLeft(a) ? KO : 0); };
  /* key → what it brings now (t: the target, for the ones that have one). */
  B.BANK = {
    'pakje-openen': (s, p) => cards(s, p, 45),
    'checklist': (s, p) => cards(s, p, 35),
    'headshot': (s, p, att) => hit(s, p, foe(s, p), E.headshotN(s, p), att),
    'binti-brandt': (s, p, att, t) => hit(s, p, t, E.BINTI_N, att),
    'alle-daken': (s, p, att) => (att && att.calc.ko ? 0.5 : 1) * danger(s, p),
    'ole': (s, p, att) => ((att && att.calc.ko) || danger(s, p) < KO + 30 ? 0 : B.lockSaves(s, p, s.players[p].active))
  };
  /* A Mosje on de Bank with such an ability and no Energy to pay for it. */
  B.wantsPay = (s, p, m) => !!KEY[m.id] && m !== s.players[p].active && !m.energy.length && m.restOn !== s.turn + 2
    && !(m.id === 'parkour-west' && s.players[p].dakenRest === s.turn + 2);

  B.bankMove = function (s, p, ab, att) {
    const t = ab.targets && B.top(ab.targets.map((u) => E.findMos(s, u).mos), (m) => hit(s, p, m, E.BINTI_N, att) + (m === foe(s, p) ? 5 : 0) - hpLeft(m) / 100);
    const gain = B.BANK[ab.key](s, p, att, t), pay = ab.pay ? B.pickPayment(s, p, ab.pay.n, ab.pay.scope) : [];
    if (gain <= (ab.pay ? Math.max(ENERGY, B.missed(s, p, pay)) : 0)) return null;
    return Object.assign({ type: 'ability', uid: ab.uid, key: ab.key }, ab.pay ? { pay } : {}, t ? { target: t.uid } : {});
  };
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
