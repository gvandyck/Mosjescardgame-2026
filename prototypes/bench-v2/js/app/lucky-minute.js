/* Bench v2: the 13:37 easter egg (Gandalf, 7 Dec 2026). During that one minute, Dutch time, the Lobby shows a banner
   that gives one Obby Crew Booster for free, once a day per player (p.daily.luckyPack = 'YYYY-MM-DD'). It is a secret:
   nothing about it anywhere else. The time is the web server's (the Date header of our own page), counted on from there
   with the browser's stopwatch, so setting the phone's clock does nothing. No server answer = no banner. */
(function (global, Shell, Save) {
  'use strict';
  const PACK = 'obby-crew';
  const FMT = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  let base = null, busy = false;   // base: { server, at } = server time at stopwatch time "at"

  async function sync() {
    try {
      const from = performance.now();
      const r = await fetch('index.html?t=' + from, { method: 'HEAD', cache: 'no-store' });
      const server = Date.parse(r.headers.get('date'));
      if (!server) return false;
      base = { server, at: (from + performance.now()) / 2 };
      return true;
    } catch (e) { return false; }   // offline: try again later
  }
  /* Today's date in Amsterdam while it is 13:37 there, else null. */
  function minute() {
    if (!base) return null;
    const p = {};
    FMT.formatToParts(base.server + performance.now() - base.at).forEach((x) => { p[x.type] = x.value; });
    return p.hour === '13' && p.minute === '37' ? p.year + '-' + p.month + '-' + p.day : null;
  }
  function open() {
    const day = minute(), me = day && Save.me();
    return me && me.daily.luckyPack !== day ? day : null;
  }

  /* Ask the server again first; the mark is checked in the same change that adds the pack, so two taps give one. */
  async function claim() {
    if (busy) return;
    busy = true;
    const day = (await sync()) && open();
    busy = false;
    if (!day || Shell.current() !== 'dashboard') return draw();
    let got = false;
    Save.changeMe((p) => {
      if (p.daily.luckyPack === day) return;
      p.daily.luckyPack = day;
      p.packs[PACK] = (p.packs[PACK] || 0) + 1;
      got = true;
    });
    if (!got) return draw();
    global.MosjesPacks.want(PACK);
    Shell.go('packs');
  }

  /* Put the banner on the Lobby, or take it away. */
  function draw() {
    const page = Shell.current() === 'dashboard' && document.querySelector('.shell-page.dash2');
    if (!page) return;
    const have = page.querySelector('.lucky'), show = !!open();
    if (!show) { if (have) have.remove(); return; }
    if (have) return;
    const bar = document.createElement('div');
    bar.className = 'mk-banners lucky';
    bar.innerHTML = '<button type="button" class="glass mk-banner hot"><b>⚡ 13:37 · ' + Shell.esc(global.MosjesStore.pack(PACK).name) +
      '</b><span><em>BUY PACK for FREE</em></span></button>';
    bar.firstChild.onclick = claim;
    page.insertBefore(bar, page.querySelector('[data-market-banners]'));
  }

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync().then(draw); });
  setInterval(draw, 1000);
  setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 5 * 60 * 1000);
  sync().then(draw);
})(window, window.Shell, window.MosjesSave);
