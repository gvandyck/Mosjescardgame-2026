/* Knock Out: three reels are your fists. Beat a Mosje and the pot grows; take it, or fight the next one with the HP you have left.
   Knocked out = pot gone. Gandalf, 1 Jan 2027: real rules and honest draws, hard to win, but a win pays more. All amounts are times your bet. */
(function (G) {
  'use strict';
  const R = G.MGR;
  const HP = 100, HEAL_AFTER = 20;         // your HP, and what you get back after a win
  const FACES = { hit: { damage: 20 }, bam: { damage: 40 }, heal: { heal: 20 }, block: { block: 10 }, miss: {} };
  /* pay = the fighter's own share: it makes all three equally good for somebody who plays well. */
  const FIGHTERS = {
    jeffrey: { reel: [['hit', 44], ['bam', 14], ['block', 14], ['heal', 6], ['miss', 22]], pay: 1.05 },
    gandoe: { reel: [['hit', 8], ['bam', 36], ['block', 4], ['heal', 6], ['miss', 46]], pay: 1.2 },
    tuk: { reel: [['hit', 36], ['bam', 8], ['block', 14], ['heal', 26], ['miss', 16]], pay: 1 }
  };
  const FOES = [
    { id: 'binti', hp: 140, hits: [[20, 1], [30, 2], [50, 1]], pot: 1 },
    { id: 'youri', hp: 150, hits: [[20, 1], [40, 2], [50, 1]], pot: 2 },
    { id: 'alyssa', hp: 160, hits: [[30, 1], [40, 1], [50, 1]], pot: 6 },
    { id: 'cless', hp: 180, hits: [[30, 1], [40, 1], [50, 2]], pot: 20 },
    { id: 'saiyan', hp: 200, hits: [[40, 1], [50, 2], [60, 1]], pot: 80 }
  ];
  const potOf = (fighter, i) => Math.round(FOES[i].pot * FIGHTERS[fighter].pay * 20) / 20;

  /* What three faces do. Three of a kind counts double. */
  function effect(faces) {
    const k = faces.every((f) => f === faces[0]) ? 2 : 1;
    const sum = (key) => k * faces.reduce((n, f) => n + (FACES[f][key] || 0), 0);
    return { damage: sum('damage'), heal: sum('heal'), block: sum('block'), triple: k === 2 && faces[0] !== 'miss' };
  }
  /* What a Mosje will hit for next. It is rolled before your punch, so you can see it coming. */
  const threat = (i, rng) => R.pick(FOES[i].hits, rng);
  const start = (fighter, rng) => ({ next: threat(0, rng),  fighter, foe: 0, hp: HP, foeHp: FOES[0].hp, pot: 0, state: 'fight' });
  /* You hit first; a Mosje that is knocked out doesn't hit back. */
  function punch(s, rng) {
    const faces = [0, 1, 2].map(() => R.pick(FIGHTERS[s.fighter].reel, rng));
    const e = effect(faces), foeHp = Math.max(0, s.foeHp - e.damage);
    let hp = Math.min(HP, s.hp + e.heal);
    if (!foeHp) {
      hp = Math.min(HP, hp + HEAL_AFTER);
      const last = s.foe === FOES.length - 1;
      return { faces, e, taken: 0, next: { ...s, hp, foeHp, pot: potOf(s.fighter, s.foe), state: last ? 'champion' : 'won' } };
    }
    const taken = Math.max(0, s.next - e.block);
    hp = Math.max(0, hp - taken);
    return { faces, e, taken, next: { ...s, next: threat(s.foe, rng), hp, foeHp, state: hp ? 'fight' : 'lost', pot: hp ? s.pot : 0 } };
  }
  const onward = (s, rng) => ({ ...s, next: threat(s.foe + 1, rng), foe: s.foe + 1, foeHp: FOES[s.foe + 1].hp, state: 'fight' });
  R.bout = { HP, FACES, FIGHTERS, FOES, potOf, effect, start, punch, onward };
})(typeof window === 'undefined' ? globalThis : window);
