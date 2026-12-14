/* Bench v2 friend match: the things that start a game — invite a friend by name, take an invite, ask for a rematch.
   Used by the friend screen, the invite pop-up and the end of a match. MosjesLiveActions: join, invite, rematch. */
(function (global, Shell, L, Store, Side, Game) {
  'use strict';
  let busy = false;
  const toast = (text) => global.UI.toast(text);

  function mySide() {
    const s = Side.side();
    if (!s) { toast('Fix your deck first.'); Shell.go('play'); }
    return s;
  }
  /* One tap at a time: a second one while the database answers does nothing. */
  async function once(job) {
    if (busy) return false;
    busy = true;
    try { return await job(); } finally { busy = false; }
  }
  /* You both asked each other: your own open invite to them is not needed any more. */
  function dropCrossed(them) {
    const Watch = global.MosjesLiveWatch;
    ((Watch && Watch.games()) || []).forEach((m) => {
      if (m.status === 'open' && m.players[0] === Store.uid() && m.players[1] === them) Store.cancel(m.id).catch(() => {});
    });
  }

  async function take(match, side) {
    await Store.join(match, side);
    dropCrossed(match.players[0]);
    const now = await Store.get(match.id);
    return !!now && Game.open(now);
  }

  /* Take a free seat and go to the board. → false when it didn't happen (the caller has nothing left to say). */
  const join = (match) => once(async () => {
    const side = mySide();
    if (!side) return false;
    try { return await take(match, side); }
    catch (e) { console.warn('[live] join', e && e.code); toast('That game isn’t open any more.'); return false; }
  });

  /* An invite only this friend can take. → its id, or false. */
  const invite = (friend) => once(async () => {
    const side = mySide();
    if (!side) return false;
    try { return await Store.create(side, friend); }
    catch (e) { console.warn('[live] invite', e && e.code); toast('The invite could not be made.'); return false; }
  });

  /* The same two again. The rematch of a match has one fixed id, so when you both ask, you end up in one game. */
  const rematch = (match) => once(async () => {
    const side = mySide();
    if (!side) return false;
    const me = Store.uid(), seat = L.seat(match, me), other = seat === 0 ? match.guest : match.host;
    const them = { uid: match.players[1 - seat], name: L.clean(other.name).slice(0, 20) };
    let id = L.rematchId(match.id);
    try {
      let there = await Store.get(id);
      if (there && there.status === 'done') { id = undefined; there = null; }
      if (!there) {
        try { await Store.create(side, them, id); }
        catch (e) { there = id ? await Store.get(id) : null; if (!there) throw e; }   // they asked at the same moment
      }
      if (there && there.status === 'open' && there.players[1] === me) return await take(there, side);
      if (there && there.status === 'playing') return Game.open(there);
      global.UI.closeSheet();
      toast('Rematch asked. Waiting for ' + them.name + '.');
      Shell.go('play');
      return true;
    } catch (e) { console.warn('[live] rematch', e && e.code); toast('The rematch could not be made.'); return false; }
  });

  global.MosjesLiveActions = { join, invite, rematch };
})(window, window.Shell, window.MosjesLiveRules, window.MosjesLiveStore, window.MosjesLiveSide, window.MosjesLiveGame);
