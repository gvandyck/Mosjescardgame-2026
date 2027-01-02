/* Punto Banco, by the usual rules: closest to 9 wins, only the last digit counts, 10 and pictures are 0. Nobody chooses a card.
   pays = what comes back, times your bet. A real casino pays 2, 9 or 10, and 1.95.
   Gandalf, 1 Jan 2027: real rules and honest draws, hard to win, but a win pays more. */
(function (G) {
  'use strict';
  const R = G.MGR, worth = (r) => (r > 9 ? 0 : r), total = (cards) => cards.reduce((n, r) => n + worth(r), 0) % 10;
  const PAYS = { punto: 2.03, tie: 10.4, banco: 1.97 };
  /* Does Banco take a third card? third = what Punto's third card is worth, or null when Punto stood. */
  function bancoDraws(b, third) {
    if (third === null) return b <= 5;
    if (b <= 2) return true;
    if (b === 3) return third !== 8;
    if (b === 4) return third >= 2 && third <= 7;
    if (b === 5) return third >= 4 && third <= 7;
    return b === 6 && (third === 6 || third === 7);
  }
  function round(rng) {
    const d = () => R.ranks.draw(rng), punto = [d(), d()], banco = [d(), d()];
    if (total(punto) < 8 && total(banco) < 8) {
      const third = total(punto) <= 5 ? d() : null;
      if (third !== null) punto.push(third);
      if (bancoDraws(total(banco), third === null ? null : worth(third))) banco.push(d());
    }
    const p = total(punto), b = total(banco);
    return { punto, banco, winner: p > b ? 'punto' : b > p ? 'banco' : 'tie' };
  }
  /* A tie gives chips on Punto and Banco back. */
  const pay = (on, winner) => (on === winner ? PAYS[on] : winner === 'tie' ? 1 : 0);
  R.punto = { PAYS, total, bancoDraws, round, pay };
})(typeof window === 'undefined' ? globalThis : window);
