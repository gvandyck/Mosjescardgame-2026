/* Bench v2: the speed of the Auto pack opener (js/app/pack-auto.js), 23 Dec 2026.
   Six speeds: 1x (id 'now', the real timing, always), 1.25x, 1.5x (free from the start), and 2x, 2.5x, 3x. Those three are rewards on
   the level track (js/app/level-track-config.js: '2x' is level 30, '2.5x' 40, '3x' 50).
   4x and 5x are gone (Gandalf, 31 Dec: "3 is fast enough"): a device that still has one picked runs at 3x; old marks in a save do nothing.
   Save: p.xp.given['speed:2x'] = 1, the reward track's own mark (level-reward.js) — the speeds you have unlocked. No field of
   their own: the online save only takes the fields firestore.rules names, and p.autoSpeeds was not one, so it was lost (24 Dec).
   The speed you picked is on this device only (localStorage), not in the save. A multiplier divides the waits between the steps
   of the opener; 1x is the timing as it was. Pure data and reads: no DOM here (the panel is js/app/auto-speed-ui.js). */
(function (G) {
  'use strict';
  const LIST = [
    { id: 'now', label: '1x', mult: 1 },
    { id: '1.25x', label: '1.25x', mult: 1.25 },
    { id: '1.5x', label: '1.5x', mult: 1.5 },
    { id: '2x', label: '2x', mult: 2 },
    { id: '2.5x', label: '2.5x', mult: 2.5 },
    { id: '3x', label: '3x', mult: 3 }
  ];
  const FREE = ['now', '1.25x', '1.5x'];
  const GONE = { '4x': '3x', '5x': '3x' };
  const KEY = 'mosjes.bench.autoSpeed';
  const track = () => (G.MosjesSinks && G.MosjesSinks.levelTrack) || [];

  const find = (id) => LIST.find((s) => s.id === id) || null;

  /* The level a speed comes with: 1 when free, the level of its track line otherwise, null for an unknown id. */
  function levelOf(id) {
    if (FREE.indexOf(id) >= 0) return 1;
    const e = track().find((x) => x.speed === id);
    return e ? e.level : null;
  }

  /* The ids unlocked for this player (save p, or null), in list order. Free speeds are always there. */
  function unlocked(p) {
    const given = (p && p.xp && p.xp.given) || {};
    return LIST.filter((s) => FREE.indexOf(s.id) >= 0 || !!given['speed:' + s.id]).map((s) => s.id);
  }

  /* The speed picked on this device, 'now' when none; a speed that is gone reads as the fastest one left. */
  function chosen() {
    try { const id = G.localStorage.getItem(KEY) || 'now'; return GONE[id] || id; } catch (e) { return 'now'; }
  }
  function setChosen(id) {
    if (!find(id)) return;
    try { G.localStorage.setItem(KEY, id); } catch (e) { /* private mode: this visit only */ }
  }

  /* The speed Auto runs at for save p: the picked one when unlocked, else Now. */
  function current(p) {
    const c = chosen();
    return unlocked(p).indexOf(c) >= 0 ? c : 'now';
  }
  /* The multiplier for save p (1 for Now). */
  function mult(p) {
    const s = find(current(p));
    return s ? s.mult : 1;
  }

  G.MosjesAutoSpeed = { LIST, FREE, find, levelOf, unlocked, chosen, setChosen, current, mult };
})(typeof window !== 'undefined' ? window : globalThis);
