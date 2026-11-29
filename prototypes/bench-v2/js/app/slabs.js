/* Bench v2 app shell: screen 7, the Slab Vault. Three routes, all in this file:
   #slabs        the vault: your showcase slab, every slab, "Slab a card"
   #slabs-grade  pick a loose card → seal & grade (costs coins) → the grade rolls → result
   #slab         one slab's detail + grade report (which slab: MosjesSlabs.open(id), remembered in the save)
   Gandalf's rules (29 Nov): 150 coins per slab; the copy leaves your loose cards; no limit; grades 1–10
   with a rare 10; every copy has a SECRET grade from the moment it is yours (slabbing only reveals it);
   the grade is the lowest of four scores (centering, corners, surface, print); one showcase slab.
   The case is clear plastic: only the card is foil, with a glow around the case that grows with the grade.
   Save: `slabs` [{ id, cardId, grade, at, scores, cert }] + `slabVault` { featured, open, cert, hidden }. */
(function (global, Shell, Save, E, R) {
  'use strict';
  const esc = Shell.esc;
  const COST = 150;
  /* Out of 100 copies: how many get each grade (the sketch's table, approved 29 Nov). */
  const ODDS = [[10, 4], [9, 16], [8, 30], [7, 28], [6, 12], [5, 6], [4, 3], [3, 1]];
  const LABEL = { 10: 'GEM MINT', 9: 'MINT', 8: 'NM-MT', 7: 'NEAR MINT', 6: 'EX-MT', 5: 'EXCELLENT', 4: 'VG-EX', 3: 'VERY GOOD', 2: 'GOOD', 1: 'POOR' };
  const PARTS = [['centering', 'Centering', 'is the picture in the middle'], ['corners', 'Corners', 'sharp, no dings'],
    ['surface', 'Surface', 'no scratches'], ['print', 'Print', 'clean ink, no specks']];
  const ROLL_MS = 1800;

  /* ---------- the numbers (pure, rng passed in) ---------- */
  function rollGrade(rng) {
    let r = rng() * 100;
    for (const [g, w] of ODDS) { if ((r -= w) < 0) return g; }
    return 7;
  }
  /* A copy's secret report: four scores, the lowest is the grade. */
  function rollScores(rng) {
    const g = rollGrade(rng), low = Math.floor(rng() * 4), s = {};
    PARTS.forEach(([k], i) => { s[k] = i === low ? g : Math.min(10, g + Math.floor(rng() * 3)); });
    return s;
  }
  const gradeOf = (s) => Math.min(s.centering, s.corners, s.surface, s.print);
  const tier = (g) => (g >= 10 ? 'g10' : g >= 9 ? 'g9' : g >= 7 ? 'g7' : 'glow');

  /* ---------- save helpers ---------- */
  function vault(p) {
    p.slabVault = Object.assign({ featured: null, open: null, cert: 0, hidden: {} }, p.slabVault);
    return p.slabVault;
  }
  /* Every loose copy gets its secret report the first time this screen sees it (then it never changes). */
  function syncHidden(rng) {
    rng = rng || Math.random;
    return Save.changeMe((p) => {
      const v = vault(p);
      Object.keys(p.collection).forEach((id) => {
        const n = Math.max(0, p.collection[id] | 0), list = v.hidden[id] || (v.hidden[id] = []);
        while (list.length < n) list.push(rollScores(rng));
        list.length = n;
      });
      Object.keys(v.hidden).forEach((id) => { if (!p.collection[id]) delete v.hidden[id]; });
    });
  }
  /* Seal one loose copy: pay, take the copy out of the collection, reveal its secret report. */
  function seal(cardId) {
    let made = null, why = null;
    Save.changeMe((p) => {
      const v = vault(p), have = p.collection[cardId] | 0;
      if (have < 1 || !E.def(cardId)) { why = 'You have no loose copy of that card.'; return; }
      if (p.coins < COST) { why = 'You need ' + COST + ' coins.'; return; }
      const scores = (v.hidden[cardId] || []).shift() || rollScores(Math.random);
      p.coins -= COST;
      if (have === 1) delete p.collection[cardId]; else p.collection[cardId] = have - 1;
      v.cert += 1;
      made = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), cardId,
        grade: gradeOf(scores), at: Date.now(), scores, cert: v.cert };
      p.slabs.push(made);
      if (!v.featured) v.featured = made.id;
    });
    return made ? { slab: made } : { error: why };
  }
  const slabsNewestFirst = (p) => p.slabs.slice().sort((a, b) => b.at - a.at);
  function featuredSlab(p) {
    const v = p.slabVault || {};
    return p.slabs.find((s) => s.id === v.featured) || slabsNewestFirst(p)[0] || null;
  }

  /* ---------- markup ---------- */
  const card = (id) => E.def(id);
  const title = (d) => (d.epithet ? d.name + ' · ' + d.epithet : d.name);
  const dateText = (ms) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const certText = (n) => 'Cert ' + String(n || 0).padStart(5, '0');
  const coinIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="var(--ui-coin)"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#0d0b14" stroke-width="1.6" opacity=".35"/></svg>';
  const coins = (p) => '<span class="chip coins" aria-label="' + p.coins + ' coins">' + coinIcon + '<b>' + p.coins + '</b></span>';
  const backIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';

  function bar(p, heading, back, backLabel) {
    return '<header class="glass topbar slab-bar"><button class="btn ghost icon" data-do="' + back + '" aria-label="' + esc(backLabel) + '">' + backIcon + '</button>' +
      '<h1>' + esc(heading) + '</h1>' + coins(p) + '</header>';
  }
  /* The slab: clear case, white grade label, the card (foil) inside. grade null = still rolling ("?"). */
  function slab(s, opts) {
    opts = opts || {};
    const d = card(s.cardId), g = s.grade;
    const num = g == null ? '?' : g;
    return '<div class="mslab ' + (g == null ? 'rolling' : tier(g)) + (opts.cls ? ' ' + opts.cls : '') + '" style="--sw:' + (opts.width || '240px') + '">' +
      '<div class="mslab-label"><div class="sl-text"><b>MOSJES GRADING</b><span class="sl-name">' + esc(title(d)) + '</span>' +
      '<small>' + esc(s.cert ? certText(s.cert) : 'Sealing…') + '</small></div>' +
      '<div class="sl-grade"><span class="num' + (g === 10 ? ' slab-rainbow' : '') + '">' + num + '</span><small>' + (g == null ? '&nbsp;' : LABEL[g]) + '</small></div></div>' +
      '<div class="mslab-well"><div class="foil">' + R.renderCard(d, { art: global.UI.art(d), width: 'calc(var(--sw) - 2 * var(--slab-pad))' }) + '<i class="shine" aria-hidden="true"></i></div></div></div>';
  }
  function slabTile(s, featured) {
    const d = card(s.cardId);
    return '<button class="slab-tile" data-open="' + esc(s.id) + '" aria-label="' + esc(title(d) + ', grade ' + s.grade + ' ' + LABEL[s.grade]) + '">' +
      slab(s, { width: 'var(--tile-w)' }) + (featured ? '<span class="pin">Showcase</span>' : '') + '</button>';
  }

  /* ---------- #slabs: the vault ---------- */
  function renderVault(el) {
    syncHidden();
    const p = Save.me(), list = slabsNewestFirst(p), top = featuredSlab(p), v = p.slabVault || {};
    const canPay = p.coins >= COST, loose = Object.keys(p.collection).some((id) => p.collection[id] > 0);
    const cta = '<button class="btn primary big" data-do="grade">Slab a card · ' + COST + ' coins</button>' +
      (!canPay ? '<p class="slab-hint">You have ' + p.coins + ' coins. Win games to save up.</p>' : !loose ? '<p class="slab-hint">No loose cards yet. Open a pack first.</p>' : '');
    const hero = top
      ? '<section class="glass slab-hero ' + tier(top.grade) + '"><div class="sh-text"><p class="eyebrow">' + (top.id === v.featured ? 'Your showcase' : 'Newest in your vault') + '</p>' +
        '<h2>' + esc(card(top.cardId).name) + (card(top.cardId).epithet ? ' <span>' + esc(card(top.cardId).epithet) + '</span>' : '') + '</h2>' +
        '<p class="sh-grade"><span class="num' + (top.grade === 10 ? ' slab-rainbow' : '') + '">' + top.grade + '</span>' + LABEL[top.grade] + '</p>' +
        '<div class="sh-actions"><button class="btn" data-open="' + esc(top.id) + '">View slab</button></div></div>' +
        '<button class="sh-slab" data-open="' + esc(top.id) + '" aria-label="View this slab">' + slab(top, { width: 'var(--hero-w)' }) + '</button></section>'
      : '<section class="glass slab-hero empty"><div class="sh-text"><p class="eyebrow">Slab Vault</p><h2>No slabs yet</h2>' +
        '<p class="sh-sub">Seal a card in a clear case to find out its grade, from 1 to a perfect 10. Every copy already has a secret grade; slabbing shows it.</p></div></section>';
    el.innerHTML = '<div class="shell-page slabs-page">' + bar(p, 'Slab Vault', 'home', 'Back to the dashboard') + hero +
      '<div class="slab-cta">' + cta + '</div>' +
      (list.length ? '<section class="slab-shelf"><h2>Your slabs <small>' + list.length + '</small></h2><div class="slab-grid">' +
        list.map((s) => slabTile(s, s.id === v.featured)).join('') + '</div></section>' : '') + '</div>';
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do],[data-open]');
      if (!b) return;
      if (b.dataset.open) return open(b.dataset.open);
      if (b.dataset.do === 'home') Shell.go('dashboard');
      if (b.dataset.do === 'grade') Shell.go('slabs-grade');
    };
  }

  /* ---------- #slabs-grade: pick → sealing → result ---------- */
  let flow = { step: 'pick', pick: null, made: null, timer: null };
  function stopRoll() { clearInterval(flow.timer); flow.timer = null; }

  function renderGrade(el) {
    syncHidden();
    const p = Save.me();
    if (flow.step === 'pick') return pickView(el, p);
    resultView(el, p);
  }
  function pickView(el, p) {
    const ids = Object.keys(E.defs).filter((id) => p.collection[id] > 0);
    if (flow.pick && !(p.collection[flow.pick] > 0)) flow.pick = null;
    const can = flow.pick && p.coins >= COST;
    const grid = ids.length
      ? '<div class="pick-grid">' + ids.map((id) => {
        const d = card(id), on = id === flow.pick;
        return '<button class="pick' + (on ? ' on' : '') + '" data-pick="' + esc(id) + '" aria-pressed="' + on + '" aria-label="Pick ' + esc(title(d)) + '">' +
          R.renderCard(d, { art: global.UI.art(d), width: 'var(--pick-w)' }) + '<span class="pk-n">×' + p.collection[id] + ' loose</span></button>';
      }).join('') + '</div>'
      : '<section class="glass slab-empty"><h2>No loose cards</h2><p>Open a pack to get cards you can slab.</p></section>';
    const sel = flow.pick ? card(flow.pick) : null;
    const why = !flow.pick ? 'Pick a card first.' : p.coins < COST ? 'You need ' + COST + ' coins; you have ' + p.coins + '.' : 'Grades are final. The copy goes into the case.';
    el.innerHTML = '<div class="shell-page slabs-page grade-page">' + bar(p, 'Slab a card', 'vault', 'Back to the Slab Vault') +
      '<p class="slab-intro">Pick a loose card. Its grade was set the moment it became yours. Slabbing reveals it, and the grade is final.</p>' +
      '<div class="grade-cols"><div class="grade-pick">' + grid + '</div>' +
      '<aside class="glass seal-panel"><p class="eyebrow">Seal &amp; grade</p>' +
      '<h2>' + (sel ? esc(title(sel)) : 'No card picked') + '</h2>' +
      (sel ? '<p class="seal-left">You have ' + p.collection[flow.pick] + ' loose cop' + (p.collection[flow.pick] === 1 ? 'y' : 'ies') + '. After this: ' + (p.collection[flow.pick] - 1) + '.</p>' : '') +
      '<p class="slab-hint" data-why>' + esc(why) + '</p>' +
      '<button class="btn primary big" data-do="seal"' + (can ? '' : ' disabled') + '>Seal &amp; grade · ' + COST + ' coins</button></aside></div></div>';
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do],[data-pick]');
      if (!b) return;
      if (b.dataset.pick) { flow.pick = b.dataset.pick === flow.pick ? null : b.dataset.pick; return renderGrade(el); }
      if (b.dataset.do === 'vault') Shell.go('slabs');
      if (b.dataset.do === 'seal') startSeal(el);
    };
  }
  function startSeal(el) {
    const res = seal(flow.pick);
    if (res.error) { const w = el.querySelector('[data-why]'); if (w) w.textContent = res.error; return; }
    flow = { step: 'sealing', pick: null, made: res.slab, timer: null };
    renderGrade(el);
    const num = el.querySelector('.slab .num');
    const fast = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const started = Date.now();
    flow.timer = setInterval(() => {
      if (Date.now() - started >= (fast ? 200 : ROLL_MS)) { stopRoll(); flow.step = 'result'; if (Shell.current() === 'slabs-grade') renderGrade(el); return; }
      if (num) num.textContent = 1 + Math.floor(Math.random() * 10);
    }, 80);
  }
  function resultView(el, p) {
    const s = flow.made, d = card(s.cardId), done = flow.step === 'result', g = s.grade;
    const left = p.collection[s.cardId] | 0;
    const head = g === 10 ? 'GEM MINT 10!' : g >= 9 ? 'Mint ' + g + '. So close.' : g >= 7 ? 'Solid ' + g + '.' : 'Rough one: ' + g + '.';
    const lowPart = PARTS.find(([k]) => s.scores[k] === g);
    const sub = g === 10 ? 'A perfect copy. It shines at the front of your Slab Vault.'
      : 'The ' + lowPart[1].toLowerCase() + ' set the grade. ' + (left > 0 ? 'You have ' + left + ' more loose cop' + (left === 1 ? 'y' : 'ies') + ' of ' + esc(d.name) + ' to try.' : 'Pull another ' + esc(d.name) + ' to chase a 10.');
    el.innerHTML = '<div class="shell-page slabs-page reveal-page">' + bar(p, done ? 'Graded' : 'Sealing', 'vault', 'Back to the Slab Vault') +
      '<div class="reveal-stage' + (done && g === 10 ? ' ten' : '') + '"><i class="burst" aria-hidden="true"></i>' +
      slab(done ? s : Object.assign({}, s, { grade: null }), { width: 'var(--reveal-w)', cls: done ? '' : 'drop' }) + '</div>' +
      (done ? '<div class="reveal-text" role="status"><h2>' + head + '</h2><p>' + sub + '</p></div>' +
        '<div class="reveal-actions"><button class="btn primary big" data-do="view">Put in vault</button><button class="btn big" data-do="again">Slab another</button></div>'
        : '<div class="reveal-text" role="status"><h2>Grading…</h2><p>Checking centering, corners, surface and print.</p></div>') + '</div>';
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do]');
      if (!b) return;
      if (b.dataset.do === 'vault') return Shell.go('slabs');
      if (flow.step !== 'result') return;
      if (b.dataset.do === 'view') Shell.go('slabs');
      if (b.dataset.do === 'again') { flow = { step: 'pick', pick: null, made: null, timer: null }; renderGrade(el); }
    };
  }

  /* ---------- #slab: one slab ---------- */
  function renderDetail(el) {
    const p = Save.me(), v = p.slabVault || {}, s = p.slabs.find((x) => x.id === v.open);
    if (!s) { Shell.showNow('slabs'); return; }
    const d = card(s.cardId), on = v.featured === s.id;
    const scores = s.scores || { centering: s.grade, corners: s.grade, surface: s.grade, print: s.grade };
    const report = PARTS.map(([k, name, what]) => '<div class="part' + (scores[k] === s.grade ? ' low' : '') + '"><b>' + scores[k] + '</b><span>' + name + '</span><small>' + what + '</small></div>').join('');
    el.innerHTML = '<div class="shell-page slabs-page detail-page">' + bar(p, 'Slab Vault', 'vault', 'Back to the Slab Vault') +
      '<div class="detail-cols"><div class="detail-stage ' + tier(s.grade) + '">' + slab(s, { width: 'var(--detail-w)' }) + '</div>' +
      '<div class="detail-side"><div class="detail-head"><p class="eyebrow">' + esc(certText(s.cert)) + '</p><h2>' + esc(d.name) + (d.epithet ? ' <span>' + esc(d.epithet) + '</span>' : '') + '</h2>' +
      '<p class="sh-grade"><span class="num' + (s.grade === 10 ? ' slab-rainbow' : '') + '">' + s.grade + '</span>' + LABEL[s.grade] + '</p></div>' +
      '<section class="glass report"><div class="rp-head"><h3>Grade report</h3><small>set when it became yours, final</small></div>' +
      '<div class="parts">' + report + '</div>' +
      '<p class="rp-note">The grade is the lowest of the four scores' + (s.grade < 10 ? ' (marked)' : '') + '. Slabbed ' + esc(dateText(s.at)) + '.</p></section>' +
      '<div class="detail-actions"><button class="btn ' + (on ? '' : 'primary') + ' big" data-do="feature" aria-pressed="' + on + '">' + (on ? 'Your showcase slab' : 'Make it my showcase') + '</button>' +
      '<button class="btn big" data-do="how" aria-expanded="false">How grading works</button></div>' +
      '<section class="glass how" hidden><h3>How grading works</h3><ul>' +
      '<li>Every card you own has a secret grade from the moment it is yours. You can’t see it until you slab it.</li>' +
      '<li>Slabbing costs ' + COST + ' coins. The copy goes into a clear case, so it leaves your loose cards.</li>' +
      '<li>The card is checked on four things: centering, corners, surface and print. The lowest score is the grade.</li>' +
      '<li>Grades go up to 10 (Gem Mint). Only about 4 in 100 copies are a 10; most are a 7 or 8.</li>' +
      '<li>Grades are final. Want a better one? Slab another copy. There is no limit.</li></ul></section></div></div></div>';
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do]');
      if (!b) return;
      if (b.dataset.do === 'vault') Shell.go('slabs');
      if (b.dataset.do === 'feature') { Save.changeMe((q) => { vault(q).featured = s.id; }); renderDetail(el); }
      if (b.dataset.do === 'how') {
        const box = el.querySelector('.how'); box.hidden = !box.hidden;
        b.setAttribute('aria-expanded', String(!box.hidden));
        if (!box.hidden) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    };
  }

  /* Open one slab's detail (Collection and Dashboard call this). */
  function open(id) {
    Save.changeMe((p) => { vault(p).open = id; });
    Shell.go('slab');
  }

  Shell.route('slabs', { render: renderVault, needsPlayer: true });
  Shell.route('slabs-grade', {
    render(el) { if (flow.step !== 'pick' && !flow.made) flow.step = 'pick'; renderGrade(el); },
    needsPlayer: true,
    leave() { stopRoll(); flow = { step: 'pick', pick: null, made: null, timer: null }; }
  });
  Shell.route('slab', { render: renderDetail, needsPlayer: true });

  global.MosjesSlabs = { COST, ODDS, LABEL, open, seal, syncHidden, rollGrade, rollScores, gradeOf, featured: () => { const p = Save.me(); return p ? featuredSlab(p) : null; } };
})(window, window.Shell, window.MosjesSave, window.MosjesEngine, window.MosjesCards);
