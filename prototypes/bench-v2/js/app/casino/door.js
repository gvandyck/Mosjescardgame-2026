/* The way into the casino: Daggoe Van Obby at the bottom of Home. The first time he comes up by himself: "Hey, pssst...".
   After that only his ears stick out; tap them and you go down. Seen or not is kept per player on this device. */
(function (G, Shell, Save) {
  'use strict';
  const doc = G.document, KEY = 'mosjes.bench.obbyMet.';
  const calm = () => !!(G.UI && G.UI.animMode && G.UI.animMode() === 'off');
  let box = null, timers = [], met = {};
  const later = (ms, f) => timers.push(G.setTimeout(f, calm() ? Math.min(ms, 200) : ms));
  const stop = () => { timers.forEach(G.clearTimeout); timers = []; };
  const id = () => (Save.current() || {}).id;
  const seen = () => { try { return !!(met[id()] || G.localStorage.getItem(KEY + id())); } catch (e) { return !!met[id()]; } };
  const remember = () => { met[id()] = true; try { G.localStorage.setItem(KEY + id(), '1'); } catch (e) { /* private mode */ } };

  function close() { stop(); if (box) box.remove(); box = null; }

  function open() {
    close();
    box = doc.createElement('div'); box.className = 'obby';
    box.innerHTML = '<div class="obby-hole"><button type="button" class="obby-dog" aria-label="Daggoe Van Obby: to the ObbyCasino"></button></div>' +
      '<div class="obby-talk" role="status"><p></p><div hidden><button type="button" class="obby-yes">Show me</button><button type="button" class="obby-no">Not now</button></div></div>';
    doc.body.append(box);
    const dog = box.querySelector('.obby-dog'), talk = box.querySelector('.obby-talk'), line = talk.querySelector('p'), btns = talk.querySelector('div');
    const pose = (p) => { box.dataset.pose = p; };
    const chat = (on) => { talk.classList.toggle('on', on); talk.inert = !on; };
    chat(false); pose('gone');
    const rest = () => { chat(false); pose('ears'); };
    function offer() {
      pose('ears');
      later(900, () => pose('up'));
      later(1350, () => { line.textContent = 'Hey, pssst...'; btns.hidden = true; chat(true); });
      later(2700, () => { line.textContent = 'Wanna earn some quick cash?!'; btns.hidden = false; });
    }
    box.querySelector('.obby-no').onclick = () => { stop(); remember(); rest(); };
    box.querySelector('.obby-yes').onclick = () => { stop(); remember(); chat(false); down(true); };
    dog.onclick = () => { if (!seen()) return; stop(); chat(false); down(false); };
    /* Not open yet: he sits there with the clock, and makes his offer the moment it is time. */
    const O = G.MosjesCasinoOpening;
    function count() {
      const ms = O.left();
      if (!ms) { chat(false); talk.classList.remove('soon'); later(500, offer); return; }
      line.innerHTML = 'Hey, pssst... something opens in <b>' + O.text(ms) + '</b>'; timers.push(G.setTimeout(count, ms % 1000 || 1000));
    }
    if (O.left()) { talk.classList.add('soon'); btns.hidden = true; const small = G.matchMedia('(max-width: 1099px)').matches; pose('ears'); later(900, () => { if (!small) pose('up'); count(); chat(true); }); return; }
    if (seen()) later(300, rest); else later(1800, offer);
  }

  /* Down: Home slides up and away, the neon sign comes on, then you are in. After the first time it is quick. */
  function down(first) {
    if (calm()) { Shell.go('casino'); return; }
    const under = doc.createElement('div'); under.className = 'obby-under' + (first ? ' first' : '');
    under.innerHTML = '<small>Underground</small><b>ObbyCasino</b>'; doc.body.append(under);
    const ms = first ? 1500 : 650, ease = 'cubic-bezier(.65,0,.3,1)', home = doc.getElementById('screen');
    if (box) box.dataset.pose = 'gone';
    under.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: ms, easing: ease, fill: 'both' });
    const up = home.animate([{ transform: 'none' }, { transform: 'translateY(-100vh)' }], { duration: ms, easing: ease, fill: 'both' });
    let went = false;
    const go = () => {
      if (went) return; went = true; up.cancel();
      if (G.ShellFx && G.ShellFx.once) G.ShellFx.once('none');
      if (Shell.current() === 'dashboard') Shell.go('casino');
      G.setTimeout(() => { under.classList.add('in'); G.setTimeout(() => under.remove(), 450); }, 250);
    };
    G.setTimeout(() => under.classList.add('lit'), ms + (first ? 200 : 0));
    G.setTimeout(go, ms + (first ? 1900 : 450)); under.onclick = () => { if (under.classList.contains('lit')) go(); };
  }

  /* Home draws itself again and again; he stays where he is until you leave it. */
  const look = () => { const on = doc.body.dataset.route === 'dashboard' && !!Save.current(); if (on && !box) open(); else if (!on && box) close(); };
  new G.MutationObserver(look).observe(doc.body, { attributes: true, attributeFilter: ['data-route'] });
  look();
  G.MosjesCasinoDoor = { seen };
})(window, window.Shell, window.MosjesSave);
