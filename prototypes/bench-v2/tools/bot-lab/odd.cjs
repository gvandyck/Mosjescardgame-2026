/* Bot lab: the odd moves we count. odd(E, s, p, a) → the names of what is wrong with action a in state s (most: at the end of a turn). */
const BASIC = ['P', 'D', 'C'], HEAL = { 'kannetje-melk': 30, 'ronald-kip': 60, 'varkenspootjes': 90 };
const PIECIE_HEAL = { 'protein-shake': 90, 'texas-pizza': 60, 'dikke-jonko': 40, 'affoe': 20, 'tikker': 120, 'broodje-doner': 120 };
const canAttack = (E, m) => E.def(m).attacks.some((x) => x.damage !== undefined && E.canPayAttack(m.energy, x.cost));

module.exports = function odd(E, s, p, a) {
  const pl = s.players[p], opp = s.players[E.other(p)], out = [], act = pl.active;
  const ends = a.type === 'endTurn' || a.type === 'attack';
  const x = a.type === 'attack' ? E.attackInfo(s, p)[a.index] : null;
  const wins = !!(x && x.calc.ko && (pl.ko.length >= 2 || !opp.bench.length));
  if (ends && !wins && !(act && act.extraAttack)) {
    if (pl.bench.length < 3 && pl.hand.some((c) => E.def(c).kind === 'mosje')) out.push('ends the turn with a Mosje in hand and room on de Bank');
    if (pl.hand.some((c) => BASIC.indexOf(E.energySym(c)) >= 0 && E.def(c).kind === 'energy' && E.playInfo(s, p, c).ok)) out.push('ends the turn without attaching Energy it could attach');
  }
  if (a.type === 'endTurn' && act && s.turn > 1) {
    const ri = E.retreatInfo(s, p);
    if (!canAttack(E, act) && ri.ok && pl.bench.some((m) => canAttack(E, m))) out.push('does nothing while a Mosje on de Bank could attack');
    if (act.boosts.length) out.push('boosts its attack and then doesn’t attack');
  }
  if (x) {
    const own = { 'Charge!': 10, 'Tot De Ochtend': 10 }[x.atk.name] || 0;
    if (!wins && own && E.hpLeft(act) <= own) out.push('Knocks Out its own Mosje');
    if (x.calc.ko && /Discard 1 Energy/.test(x.atk.text || '') && E.attackInfo(s, p).some((y) => y.ok && y.calc.ko && !/Discard 1 Energy/.test(y.atk.text || ''))) out.push('throws away Energy when a cheaper attack also Knocks Out');
  }
  const card = a.uid && pl.hand.find((c) => c.uid === a.uid), t = a.target && E.findMos(s, a.target);
  /* A healing Energy on a Mosje with no damage is fine as plain Energy, unless a Basic Energy in hand does the same job. */
  const same = (m, c) => E.def(c).kind === 'energy' && E.def(c).energy === 'basic' && E.def(m).attacks.some((x) => x.cost.indexOf(E.energySym(c)) >= 0);
  if (card && t && a.type === 'attach' && HEAL[card.id] && t.mos.damage < 20 && pl.hand.some((c) => same(t.mos, c))) out.push('uses a healing card with nothing to heal');
  if (card && t && a.type === 'play' && PIECIE_HEAL[card.id] && t.mos.damage < 20) out.push('uses a healing card with nothing to heal');
  if (a.type === 'place' && s.place && act) {
    const by = (m, id) => (!m ? 0 : { gym: 'Physical', woonkamer: 'Digital', 'het-podium': 'Creative' }[id] === E.def(m).type ? 30 : E.FRIEND_PLACE[id] && E.isFriend(m, E.FRIEND_PLACE[id].who) ? E.FRIEND_PLACE[id].n : 0);
    const plus = (id) => by(act, id) - by(opp.active, id);   // what it does for you more than for them
    if (plus(s.place.id) > plus(card.id)) out.push('replaces a Place that helps its own attack');
  }
  if (card && a.type === 'play' && card.id === 'jeffreys-plates' && t.mos === act && E.attackInfo(s, p).some((y) => y.ok && !y.calc.noDamage)) out.push('puts Plates on a Jeffrey that was ready to attack');
  if (a.type === 'promote') {
    const m = pl.bench.find((b) => b.uid === a.uid);
    if (!canAttack(E, m) && pl.bench.some((b) => canAttack(E, b))) out.push('moves up a Mosje that can’t attack while another could');
  }
  return out;
};
