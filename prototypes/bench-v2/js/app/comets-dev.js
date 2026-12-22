/* Bench v2: try the Comets boost without paying (Gandalf, 22 Dec 2026: "do a testrun without the actual paypal payment").
   Open the game with ?local&comets-test (e.g. http://localhost:5967/prototypes/bench-v2/index.html?local&comets-test).
   Only on this device (the ?local save): online it does nothing, and there the store and firestore.rules refuse a boost
   from any browser anyway. It makes sure there is a player with slabs (a test player with three slabs if there is none),
   gives one boost if none waits, and then shows what a real donor sees: the message → pick a slab → confirm. */
(function (global, Save) {
  'use strict';
  if (!new URLSearchParams(global.location.search).has('comets-test')) return;
  const TEN = { centering: 10, corners: 10, surface: 10, print: 10, v: 3 };

  /* Three slabs to try it on: a plain 10 and a Wavey 10 of a Mosje, a Holo 9 of another kind of card. */
  function testSlabs() {
    const defs = global.MosjesEngine.defs, ids = Object.keys(defs).filter((id) => defs[id].art);
    const mosjes = ids.filter((id) => defs[id].kind === 'mosje'), other = ids.find((id) => defs[id].kind !== 'mosje' && defs[id].kind !== 'energy');
    return [
      { id: 'cmt-a', cardId: mosjes[0], grade: 10, finish: 'normal', scores: TEN, cert: 990001, at: Date.now() },
      { id: 'cmt-b', cardId: mosjes[1], grade: 10, finish: 'wavey', scores: TEN, cert: 990002, at: Date.now() - 1 },
      { id: 'cmt-c', cardId: other, grade: 9, finish: 'holo', scores: Object.assign({}, TEN, { corners: 9 }), cert: 990003, at: Date.now() - 2 }
    ];
  }
  async function run() {
    if (Save.mode === 'cloud') return;
    if (!Save.current()) { Save.create('Gandalf'); global.MosjesCollection.giveStarter('sterke-jongens'); }
    if (!Save.me().slabs.length) Save.changeMe((p) => { p.slabs = testSlabs(); });
    Save.changeMe((p) => { p.slabs.forEach((x) => { delete x.comets; }); });   // the first build marked the slab itself
    await global.MosjesComets.load(true);
    if (!global.MosjesComets.got()) { await global.MosjesCometStore.grant(1); await global.MosjesComets.load(true); }
    global.Shell.showNow('slabs');
    global.MosjesCometsUI.check({ again: true });
  }
  global.addEventListener('load', () => setTimeout(run, 300));
})(window, window.MosjesSave);
