/* Bench v2: the mouse wheel moves a carousel sideways, if you want that (Gandalf, 31 Dec 2026: "scrolling with mousewheel in
   carousel should be a setting (enable/disable) for users"). In your menu: Settings, Game. Off until you turn it on: the wheel
   then scrolls the page as always. Saved per device.
   MosjesWheelScroll: on() · set(bool) · hasMouse() · steps(el, move) = move(1 | -1) per notch.
   Used by the Market's "New on the market" (market-new.js). */
(function (global) {
  'use strict';
  const KEY = 'mosjes.bench.wheel', NOTCH = 60, REST = 140;   // a trackpad sends many small moves: one step per NOTCH px, at most one per REST ms
  let now = null;
  const on = () => {
    if (now === null) { try { now = global.localStorage.getItem(KEY) === 'on'; } catch (e) { now = false; } }
    return now;
  };
  function set(v) { now = !!v; try { global.localStorage.setItem(KEY, now ? 'on' : 'off'); } catch (e) { /* private mode */ } }
  const hasMouse = () => global.matchMedia('(any-pointer: fine)').matches;

  /* Up and down only (sideways already works by itself), and never Ctrl + wheel: that zooms the page. */
  const wanted = (ev) => on() && !ev.ctrlKey && Math.abs(ev.deltaY) > Math.abs(ev.deltaX);
  const px = (ev) => ev.deltaY * (ev.deltaMode === 1 ? 33 : ev.deltaMode === 2 ? 400 : 1);

  function steps(el, move) {
    let sum = 0, last = 0;
    el.addEventListener('wheel', (ev) => {
      if (!wanted(ev)) return;
      ev.preventDefault();
      const t = ev.timeStamp;
      if (t - last < REST) return;
      if (sum * ev.deltaY < 0) sum = 0;   // the other way: start again
      sum += px(ev);
      if (Math.abs(sum) < NOTCH) return;
      move(sum > 0 ? 1 : -1);
      sum = 0; last = t;
    }, { passive: false });
  }

  global.MosjesWheelScroll = { on, set, hasMouse, steps };
})(window);
