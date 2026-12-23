/* For js/mosjes-cards.js, after FINISH.dubbel (and after frosty / golfje / bolle). */
  /* Foil library (23 Dec): six picture effects, drawn by js/foil-fx.js (load it before this file). */
  if (global.MosjesFoilFx) global.MosjesFoilFx.ids.forEach(function (id) {
    FINISH[id] = function (card, artUrl) { return global.MosjesFoilFx.layer(id, card, artUrl); };
  });
