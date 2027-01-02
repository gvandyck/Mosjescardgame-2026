/* Bench v2 game screen: multi-step player actions (target → tool → destination → pay → dispatch). Only legal options are offered. */
(function (UI, E) {
  'use strict';
  const F = UI.flow = {};

  /* Targeting mode: pulse the legal tiles, prompt + Cancel in the banner. */
  F.pick = function (prompt, targets, done) {
    UI.st.pick = { prompt, targets, done };
    UI.render();
    const first = document.querySelector('.tile.target');
    if (first && !UI.isDesk()) first.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  F.cancelPick = function () { UI.st.pick = null; UI.render(); };

  /* Pay n Energy: free → [], one way to pay → [] (the engine pays it), else ask. */
  F.pay = function (title, n, scope, done, cancel) {
    const s = UI.st.g;
    if (!n || E.paysExactly(E.payOptions(s, E.actor(s), scope), n)) { done([]); return; }
    UI.paySheet(title, n, scope, done, cancel);
  };

  /* The cards from your hand that card c costs (DISCARD_COST, costs.js): none → [], else you pick, also when there is only 1 left. */
  F.toss = function (c, done, cancel) {
    const pl = UI.st.g.players[E.actor(UI.st.g)], n = E.discardCost(c, pl), picked = [];
    const next = () => (picked.length >= n ? done(picked) : UI.pickCards(E.nm(c) + ': discard ' + (n > 1 ? 'card ' + (picked.length + 1) + ' of ' + n : '1 card'), E.tossOptions(pl, c).filter((x) => picked.indexOf(x.uid) < 0),
      (u) => { picked.push(u); next(); }, cancel));
    next();
  };

  /* The banner prompt for a Piecie's target. */
  const PROMPT = {
    'kleine-taks': 'Kleine Taks: pick their Mosje (30 damage)',
    'minimap': 'Minimap: pick their Mosje on de Bank that becomes the Active',
    'harde-didde': 'Harde Didde: pick their Mosje (20 HP or less left)', 'bong-hit-demolition': 'Bong Hit Demolition: pick their Mosje with a tool or Energy',
    'de-belt': 'De Belt: pick their Mosje with a tool', 'tikker': 'Tikker: who heals 120 (and can’t attack next turn)?', 'stripje-bennies': 'Stripje Bennies: on which Mosje (10 damage a turn, 3 turns)?', 'larry-zegeltje': 'Larry: on which Mosje (3 turns)?', 'grammetje-pieter': 'Grammetje Pieter: on which Mosje (3 turns)?', 'protein-shake': 'Protein Shake: pick a Physical Mosje', 'texas-pizza': 'Texas Pizza: who eats (and can’t attack this turn)?', 'broodje-doner': 'Broodje Döner: who eats?', 'chefs-special': 'Chef’s Special: who eats?'
  };
  const toolPrompt = (c) => (E.isPet(c) ? E.nm(c) + ' move in with…' : E.nm(c) + ' goes onto…');

  /* o (a drag, js/ui/desk-drag.js): { spot } the spot on de Bank a Mosje was dropped on, { target } the Mosje a card was dropped on. */
  F.playHand = function (uid, o) {
    const s = UI.st.g, v = UI.st.viewer, pl = s.players[v], c = E.handCard(pl, uid), info = E.playInfo(s, v, c);
    if (!info.ok) { UI.toast(info.reason); return; }
    const name = E.nm(c);
    if (info.kind === 'bench') return UI.dispatch(o && o.spot >= 0 ? { type: 'bench', uid, spot: o.spot } : { type: 'bench', uid });
    if (info.kind === 'place') return UI.dispatch({ type: 'place', uid });
    if (info.kind === 'attach') return F.pick('Attach ' + name + ' to…', info.targets, (t) => UI.dispatch({ type: 'attach', uid, target: t }));
    const a = { type: 'play', uid };
    const finish = () => F.pay('Pay for ' + name, info.costs && a.target ? info.costs[a.target] : info.cost, 'all',
      (pay) => F.toss(c, (toss) => UI.dispatch(Object.assign(a, { pay }, toss.length ? { toss } : {}))));
    /* De Belt: which of your Mosjes gets the tool. */
    const dest = () => {
      if (!info.pickDest) return finish();
      const tool = E.findMos(s, a.target).mos.tools.find((x) => x.uid === a.toolUid);
      const ok = E.mosjesOf(pl).filter((m) => E.toolFits(m, tool)).map((m) => m.uid);
      if (ok.length === 1) { a.dest = ok[0]; return finish(); }
      F.pick('De Belt: ' + E.nm(tool) + ' goes to…', ok, (t) => { a.dest = t; finish(); });
    };
    /* Bong Hit Demolition (a tool or an Energy), De Belt: which card (only asked when there is more than one). */
    const tool = () => {
      if (!info.pickTool) return finish();
      let tools = E.findMos(s, a.target).mos.tools;
      if (info.pickEnergy) tools = tools.concat(E.findMos(s, a.target).mos.energy);
      if (info.pickDest) tools = tools.filter((x) => E.mosjesOf(pl).some((m) => E.toolFits(m, x)));
      if (tools.length === 1) { a.toolUid = tools[0].uid; return dest(); }
      UI.pickCards(name + (info.pickEnergy ? ': which card?' : ': which tool?'), tools, (tu) => { a.toolUid = tu; dest(); });
    };
    const target = () => {
      if (!info.targets) return finish();
      if (o && o.target && info.targets.indexOf(o.target) >= 0) { a.target = o.target; return tool(); }   // dropped on it: no need to ask
      const prompt = PROMPT[c.id] || (E.isTool(c) ? toolPrompt(c) : name + ': pick one of your Mosjes');
      F.pick(prompt, info.targets, (t) => { a.target = t; tool(); });
    };
    if (info.energyFromHand) {
      const ids = {}, uniq = info.energyFromHand.filter((u) => { const id = E.handCard(pl, u).id; if (ids[id]) return false; ids[id] = 1; return true; });
      if (uniq.length === 1) { a.energyUid = uniq[0]; return target(); }
      return UI.pickCards('Redbouleh: which Basic Energy?', uniq.map((u) => E.handCard(pl, u)), (eu) => { a.energyUid = eu; target(); });
    }
    target();
  };

  F.retreat = function () {
    const s = UI.st.g, v = UI.st.viewer, ri = E.retreatInfo(s, v);
    if (!ri.ok) { UI.toast(ri.reason); return; }
    F.pick((ri.free.length === ri.targets.length ? 'Switch' : 'Retreat') + ': who moves up?', ri.targets, (t) =>
      F.pay('Retreat ' + E.nm(s.players[v].active), ri.free.indexOf(t) >= 0 ? 0 : ri.cost, 'active', (pay) => UI.dispatch({ type: 'retreat', target: t, pay })));
  };

  /* Youri (draw 1) or Tuk (roll to heal one of your Mosjes). */
  F.ability = function (uid, key) {
    const s = UI.st.g, v = UI.st.viewer, list = E.abilities(s, v);
    const ab = list.find((x) => x.uid === uid && (!key || x.key === key)) || list[0];
    if (!ab || !ab.ok) { UI.toast(ab ? ab.reason : 'No ability'); return; }
    const press = (pay, target) => UI.dispatch(Object.assign({ type: 'ability', uid: ab.uid }, ab.key ? { key: ab.key } : {}, pay ? { pay } : {}, target ? { target } : {}));
    if (ab.key) {   // a target (Binti Brandt; no question when there is only one), then the Energy
      const pay = (target) => { const go = (uids) => press(uids, target); if (ab.pay) F.pay(ab.short, ab.pay.n, ab.pay.scope, go); else go(); };
      return ab.targets && ab.targets.length > 1 ? F.pick(ab.prompt, ab.targets, pay) : pay(ab.targets && ab.targets[0]);
    }
    if (!ab.targets) return press();
    F.pick('Kattenknuffel: who heals?', ab.targets, (t) => UI.dispatch({ type: 'ability', uid: ab.uid, target: t }));
  };

  const BENCH_PROMPT = { 'Aloha Tech Support': 'pick a Mosje on de Bank for the Energy' };
  F.attack = function (index) {
    const s = UI.st.g, v = UI.st.viewer, x = E.attackInfo(s, v)[index];
    if (!x || !x.ok) { UI.toast(x ? x.reason : 'No attack'); return; }
    if (x.needs === 'ownAny') {   // heal attacks: pick which of your Mosjes heals; no pick when only one is hurt (or none)
      const hurt = E.mosjesOf(s.players[v]).filter((m) => m.damage > 0);
      if (hurt.length > 1) return F.pick(x.atk.name + ': who heals 20?', hurt.map((m) => m.uid), (t) => UI.dispatch({ type: 'attack', index, target: t }));
      return UI.dispatch({ type: 'attack', index, target: hurt.length ? hurt[0].uid : undefined });
    }
    const bench = x.needs === 'oppBench' ? s.players[E.other(v)].bench : x.needs === 'ownBench' ? s.players[v].bench : [];
    if (bench.length > 1) return F.pick(x.atk.name + ': ' + ((E.BENCH_HIT[x.atk.name] ? 'pick their Mosje on de Bank (' + E.BENCH_HIT[x.atk.name](s, v) + ' damage)' : BENCH_PROMPT[x.atk.name]) || 'Rugbybal: pick their Mosje on de Bank (30 damage)'), bench.map((m) => m.uid), (t) => UI.dispatch({ type: 'attack', index, target: t }));
    UI.dispatch({ type: 'attack', index, target: bench.length ? bench[0].uid : undefined });
  };
})(window.UI, window.MosjesEngine);
