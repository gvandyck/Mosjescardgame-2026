/* Bench v2: what Daggoe Van Obby asks is written by the owner's game only (security fixes, 8 Dec 2026; firestore.rules
   ruilVisits). So when an account on the allowlist opens the game, this puts up his coming visit: days ahead, or the same
   evening. Players can't read it until he is in town. MosjesFire.putUpVisit() → true when that visit is up. */
(function (global, Save) {
  'use strict';
  const F = global.MosjesFire;
  if (!F || !Save || Save.mode !== 'cloud') return;
  let up = null, busy = null;   // the week that is up already; the try under way

  async function put() {
    if (!Save.cloud.onAdminList()) return false;
    const T = global.MosjesMarketTime, R = global.MosjesRuil;
    const week = T.weekNo(R.hours(F.now()).opensAt);
    if (up === week) return true;
    const ref = F.ref('ruilVisits/' + week);
    if (!(await F.fs().getDoc(ref)).exists()) await F.fs().setDoc(ref, R.visit(week));
    up = week;
    return true;
  }
  F.putUpVisit = () => {
    if (!busy) busy = put().catch((e) => { console.warn('[ruil] could not put up the visit', e); return false; }).finally(() => { busy = null; });
    return busy;
  };
  /* Goes along with the Market's other chores (any look at the Market, the home screen too). */
  const take = F.takeDue;
  F.takeDue = function () { F.putUpVisit(); return take ? take() : Promise.resolve(); };
})(window, window.MosjesSave);
