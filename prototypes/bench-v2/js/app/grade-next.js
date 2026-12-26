/* Bench v2: "Slab another" inside the grade pop-up (js/app/grade-result.js; Gandalf, 26 Dec 2026): your loose cards, tap one,
   send it, and you are back in your Vault. Each card starts on your best copy; with more copies you pick which one. The price,
   the reasons why not and the sending itself are those of "Slab a card" (js/app/slabs.js: offer, sendButtons, send).
   MosjesGradeNext.mount(el, { x: the close button's html, live() → still open?, done(note) → away, to the Vault }) */
(function (global, Shell, Save) {
  'use strict';
  const E = global.MosjesEngine, esc = Shell.esc;
  const S = () => global.MosjesSlabs, C = () => global.MosjesCopies;
  const title = (d) => d.name + (d.epithet ? ' · ' + d.epithet : '');

  function cards(p) {
    const ids = Object.keys(E.defs).filter((id) => p.collection[id] > 0).sort((a, b) => (E.def(a).number || 0) - (E.def(b).number || 0));
    if (!ids.length) return '<p class="gr-none">No loose cards. Open a pack to get cards you can slab.</p>';
    return '<div class="gr-cards">' + ids.map((id) => {
      const d = E.def(id), best = C().bestCopy(p, id) || {};
      return '<button type="button" class="gr-card" data-pick="' + esc(id) + '" aria-pressed="false" aria-label="Pick ' + esc(title(d)) + '">' +
        global.MosjesCards.renderCard(d, { art: global.UI.art(d), width: 'var(--gr-card)', finish: best.finish || 'normal', condition: best.scores || null }) +
        global.MosjesCollection.finTag(best) + '</button>';
    }).join('') + '</div>';
  }
  function foot(st, error) {
    const p = Save.me(), o = S().offer(p, st.pick, st.copy);
    return (st.pick ? S().copyRow(p, st.pick, st.copy) : '') + '<p class="slab-hint" data-why role="status">' + esc(error || o.why) + '</p>' +
      '<div class="gr-send">' + S().sendButtons(o, !!st.pick) + '</div>';
  }
  function mount(el, o) {
    const st = { pick: null, copy: 0, busy: false };
    el.innerHTML = '<section class="gr-panel gr-pick" role="dialog" aria-modal="true" aria-label="Slab a card" tabindex="-1">' + o.x +
      '<h2>Slab a card</h2>' + cards(Save.me()) + '</section>';
    const box = el.firstChild;
    if (box.querySelector('.gr-cards')) box.insertAdjacentHTML('beforeend', '<div class="gr-foot">' + foot(st) + '</div>');
    const q = (s) => box.querySelector(s);
    const redraw = (error) => { q('.gr-foot').innerHTML = foot(st, error); };
    box.focus({ preventScroll: true });
    box.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-pick],[data-copy],[data-do]');
      if (!b || b.disabled || st.busy) return;
      if (b.dataset.pick) {
        st.pick = b.dataset.pick; st.copy = Math.max(0, C().bestIndex(Save.me(), st.pick));
        box.querySelectorAll('[data-pick]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
        q('.gr-cards').classList.add('has');
        q('h2').textContent = title(E.def(st.pick));
        return redraw();
      }
      if (b.dataset.copy != null) {
        st.copy = +b.dataset.copy; redraw();
        const same = q('[data-copy="' + st.copy + '"]');
        return same && same.focus({ preventScroll: true });
      }
      const speed = S().SPEED_OF_DO[b.dataset.do];
      if (!speed || !st.pick) return;   // the × is the pop-up's own
      st.busy = true;
      box.querySelectorAll('.gr-send .btn').forEach((x) => { x.disabled = true; });
      const r = await S().send(st.pick, st.copy, { speed });
      st.busy = false;
      if (!o.live()) { if (!r.error) S().refresh(); return; }
      if (r.error) return redraw(r.error);
      o.done(S().sentNote(r.sent));
    });
  }
  global.MosjesGradeNext = { mount };
})(window, window.Shell, window.MosjesSave);
