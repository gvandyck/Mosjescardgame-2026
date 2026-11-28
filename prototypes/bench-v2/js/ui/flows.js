/* Bench v2 game screen: multi-step player actions (target → pay → dispatch). Only legal options are offered. */
(function (UI, E) {
  'use strict';
  const F = UI.flow = {};

  /* Targeting mode: pulse the legal tiles, prompt + Cancel in the banner. */
  F.pick = function (prompt, targets, done) {
    UI.st.pick = { prompt, targets, done };
    UI.render();
    const first = document.querySelector('.tile.target');
    if (first) first.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  F.cancelPick = function () { UI.st.pick = null; UI.render(); };

  /* Pay n Energy: free → [], one way to pay → [] (the engine pays it), else ask. */
  F.pay = function (title, n, scope, done, cancel) {
    const s = UI.st.g;
    if (!n || E.payOptions(s, E.actor(s), scope).length === n) { done([]); return; }
    UI.paySheet(title, n, scope, done, cancel);
  };

  F.playHand = function (uid) {
    const s = UI.st.g, v = UI.st.viewer, c = E.handCard(s.players[v], uid), info = E.playInfo(s, v, c);
    if (!info.ok) { UI.toast(info.reason); return; }
    const name = E.nm(c);
    if (info.kind === 'bench') return UI.dispatch({ type: 'bench', uid });
    if (info.kind === 'place') return UI.dispatch({ type: 'place', uid });
    if (info.kind === 'attach') return F.pick('Attach ' + name + ' to…', info.targets, (t) => UI.dispatch({ type: 'attach', uid, target: t }));
    const finish = (extra) => F.pay('Pay for ' + name, info.cost, 'all', (pay) => UI.dispatch(Object.assign({ type: 'play', uid, pay }, extra)));
    const withTarget = (extra) => {
      if (!info.targets) return finish(extra);
      const prompt = c.id === 'kleine-taks' ? 'Kleine Taks: pick a Benched Mosje' : c.id === 'bowie-stormey' ? 'Bowie & Stormey move in with…'
        : c.id === 'rebouleh' ? 'Rebouleh: pick a Benched Mosje' : name + ': pick one of your Mosjes';
      F.pick(prompt, info.targets, (t) => finish(Object.assign({ target: t }, extra)));
    };
    if (info.energyFromHand) {
      const ids = {}, uniq = info.energyFromHand.filter((u) => { const id = E.handCard(s.players[v], u).id; if (ids[id]) return false; ids[id] = 1; return true; });
      if (uniq.length === 1) return withTarget({ energyUid: uniq[0] });
      return UI.pickCardSheet('Rebouleh: which Basic Energy?', uniq, (eu) => withTarget({ energyUid: eu }));
    }
    withTarget({});
  };

  F.retreat = function () {
    const s = UI.st.g, v = UI.st.viewer, ri = E.retreatInfo(s, v);
    if (!ri.ok) { UI.toast(ri.reason); return; }
    F.pick('Retreat: who moves up?', ri.targets, (t) =>
      F.pay('Retreat ' + E.nm(s.players[v].active), ri.cost, 'active', (pay) => UI.dispatch({ type: 'retreat', target: t, pay })));
  };

  F.ability = function () { UI.dispatch({ type: 'ability' }); };

  F.attack = function (index) {
    const s = UI.st.g, v = UI.st.viewer, x = E.attackInfo(s, v)[index];
    if (!x || !x.ok) { UI.toast(x ? x.reason : 'No attack'); return; }
    const bench = x.needs === 'oppBench' ? s.players[E.other(v)].bench : x.needs === 'ownBench' ? s.players[v].bench : [];
    if (bench.length > 1) {
      const prompt = x.needs === 'oppBench' ? x.atk.name + ': pick their Benched Mosje (20 damage)' : x.atk.name + ': pick a Benched Mosje for the Energy';
      return F.pick(prompt, bench.map((m) => m.uid), (t) => UI.dispatch({ type: 'attack', index, target: t }));
    }
    UI.dispatch({ type: 'attack', index, target: bench.length ? bench[0].uid : undefined });
  };
})(window.UI, window.MosjesEngine);
