/* Bench v2: "Sell bulk" in the Collection (Gandalf, 7 Dec 2026: "sells all lowest quality cards"; 9 Dec: "an option to sell bulk >
   popup shows a selector for which card you're wanting to sell (grade/type/rarity etc)").
   "Sell bulk" opens a popup (js/app/sell-bulk-ui.js) with three filters: grade (up to ...), card type and finish. It starts on the
   safe choice: grade 8.5 and lower, plain Common only, every type. The popup shows what it will sell; one yes sells exactly that.
   Picking 9 or better needs one more yes (Gandalf, 9 Dec: "Yes, but safely").
   ALWAYS kept, whatever the filters say: your best copy of every card and the copies in your deck. Slabs are not loose copies,
   so they are never in here. It pays the single-sell prices (js/app/sell-raw.js) added up, no fee.
   MosjesSellBulk.spare(p) / .picks(p, filter) / .quote(p, filter) / .sell(uids) / .ask() / .SAFE / .GRADE_CAPS. */
(function (global) {
  'use strict';
  const C = () => global.MosjesCopies;
  /* Grade choices: "up to" this grade (Infinity = any grade). */
  const GRADE_CAPS = [8.5, 9, 9.5, Infinity];
  /* The safe starting choice (today's one-tap rule): grade 8.5 and lower, plain Common only, every card type (kinds: null). */
  const SAFE = { maxGrade: 8.5, finishes: ['normal'], kinds: null };

  /* Every loose copy that may be sold at all: [{ id, uid, coins, grade, finish, kind }]. Never your best copy of a card, never a
     copy in your deck (slabs are not loose copies). */
  function spare(p) {
    const out = [];
    global.MOSJES_DECK.cards.forEach(({ id, kind }) => {
      const best = C().bestIndex(p, id), deck = global.MosjesDeck ? global.MosjesDeck.copiesOf(p, id) : [];
      C().list(p, id).forEach((c, i) => {
        if (i === best || deck.indexOf(c.uid) >= 0) return;
        out.push({ id, uid: c.uid, coins: global.MosjesSellRaw.price(id, c), grade: C().gradeOfCopy(c), finish: c.finish || 'normal', kind });
      });
    });
    return out;
  }
  /* The copies a filter takes: filter = { maxGrade, finishes: [finish], kinds: [kind] | null (any) }; default = SAFE. */
  function picks(p, filter) {
    const f = Object.assign({}, SAFE, filter || {});
    return spare(p).filter((x) => x.grade <= f.maxGrade && f.finishes.indexOf(x.finish) >= 0 && (!f.kinds || f.kinds.indexOf(x.kind) >= 0));
  }
  /* { copies, coins, uids } for a list of picks. */
  const sum = (list) => ({ copies: list.length, coins: list.reduce((a, x) => a + x.coins, 0), uids: list.map((x) => x.uid) });
  const quote = (p, filter) => sum(picks(p, filter));

  /* Sell the copies the player said yes to (only those that are still spare: never more than the popup showed). Resolves to
     { copies, coins, left? (js/app/sell-run.js) } or, when nothing went, { copies: 0, coins: 0, error }. */
  async function sell(uids) {
    const go = spare(global.MosjesSave.me()).filter((x) => uids.indexOf(x.uid) >= 0);
    const r = go.length ? await global.MosjesSellRun.sell(go) : sum([]);
    return r.error ? Object.assign(sum([]), r) : r;
  }

  const KEEP = 'your best copy of every card, your deck and your slabs';
  /* The popup (sell-bulk-ui.js). Resolves to the sale (sum), { copies: 0 } when there is nothing at all to sell, or null on Cancel. */
  async function ask() {
    if (global.MosjesDeck) global.MosjesDeck.sync();   // old saves: every copy needs its id before we can tell deck copies apart
    const p = global.MosjesSave.me();
    if (!spare(p).length) return sum([]);
    /* Online: the popup's prices count the Market as it is now, like the sale itself (js/market/fire-live.js F.fresh). */
    const F = global.MosjesFire;
    if (global.MosjesSave.mode === 'cloud' && F && F.fresh) await F.fresh().catch((e) => console.warn('[sell] market', e));
    const sold = await global.MosjesSellBulkUI.open();
    return sold ? sell(sold.uids) : null;
  }

  global.MosjesSellBulk = { spare, picks, quote, sell, ask, KEEP, SAFE, GRADE_CAPS };
})(globalThis);
