/* Bench v2: the note pop-up of the Card index (js/app/card-index.js): what should change, plus reference pictures (20 Dec 2026).
   Pictures: "Add picture" or paste one into the text; they upload at once (js/app/card-refs.js). The upload key is asked here the
   first time on a device. Save keeps the note; Cancel deletes the pictures added this time; a removed picture is deleted on Save. */
(function (global) {
  'use strict';
  const esc = global.Shell.esc, Notes = global.MosjesCardNotes, Refs = global.MosjesCardRefs;
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  let box = null;

  const thumbs = (urls) => urls.map((u, i) => '<figure class="ci-ref"><a href="' + esc(u) + '" target="_blank" rel="noopener"><img src="' + esc(u) +
    '" alt="Reference picture ' + (i + 1) + '"></a><button class="x-close ci-ref-x" data-i="' + i + '" aria-label="Remove picture ' + (i + 1) + '">' + X + '</button></figure>').join('');

  /* The note's look in its row: the text, and small pictures that open full size. */
  const rowHtml = (id) => esc(Notes.get(id)) + (Notes.refs(id).length ? '<span class="ci-row-refs">' + Notes.refs(id).map((u, i) =>
    '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img src="' + esc(u) + '" alt="Reference picture ' + (i + 1) + '" loading="lazy"></a>').join('') + '</span>' : '');

  /* title: the card's number and name. Resolves true when saved. */
  async function open(id, title) {
    const had = Notes.get(id), old = Notes.refs(id);
    const st = { urls: old.slice(), added: [], busy: 0, waiting: [], closed: false };
    const yes = await global.MosjesConfirm.open({
      title, ok: 'Save note',
      html: '<label class="ci-note-lbl" for="ci-note-in">What should change on this card?</label>' +
        '<textarea id="ci-note-in" class="ci-note-in" rows="4" maxlength="1000" placeholder="e.g. new art, attack too weak">' + esc(had) + '</textarea>' +
        '<div class="ci-refs"></div>' +
        '<div class="ci-key" hidden><input class="ci-key-in" type="password" autocomplete="off" aria-label="Upload key" placeholder="Upload key (once on this device)">' +
        '<button class="btn ci-key-go">Use key</button></div>' +
        '<div class="ci-ref-row"><button class="btn ci-ref-add">Add picture</button><input class="ci-ref-file" type="file" accept="' + Refs.TYPES.join(',') + '" multiple hidden>' +
        ((had || old.length) ? '<button class="btn link ci-note-clear">Clear note</button>' : '') + '</div>' +
        '<p class="ci-ref-msg" role="status"></p>',
      onOpen(el) {
        el.classList.add('ci-note-pop');
        const ta = el.querySelector('textarea'), list = el.querySelector('.ci-refs'), msg = el.querySelector('.ci-ref-msg');
        const keyRow = el.querySelector('.ci-key'), keyIn = el.querySelector('.ci-key-in'), file = el.querySelector('.ci-ref-file');
        const save = () => el.querySelector('[data-c=yes]').click();
        const draw = () => { list.innerHTML = thumbs(st.urls) + (st.busy ? '<p class="ci-ref-busy">Uploading ' + st.busy + '…</p>' : ''); };
        const askKey = (why) => { keyRow.hidden = false; msg.textContent = why; keyIn.focus(); };
        function send(files) {
          files = files.filter((f) => f && f.type && f.type.startsWith('image/'));
          if (!files.length) return;
          if (!Refs.key()) { st.waiting.push(...files); askKey('Type the upload key once on this device.'); return; }
          msg.textContent = '';
          files.forEach((f) => {
            st.busy++; draw();
            Refs.upload(f).then((u) => {
              if (st.closed && !st.saved) { Refs.remove(u); return; }   // cancelled while it was uploading
              st.added.push(u);
              if (!st.closed) st.urls.push(u);
            }, (e) => {
              if (!Refs.key()) { st.waiting.push(f); askKey(e.message); } else msg.textContent = e.message;
            }).then(() => { st.busy--; if (!st.closed) draw(); });
          });
        }
        el.querySelector('.ci-ref-add').addEventListener('click', () => file.click());
        file.addEventListener('change', () => { send([...file.files]); file.value = ''; });
        ta.addEventListener('paste', (ev) => {
          const imgs = [...(ev.clipboardData ? ev.clipboardData.files : [])].filter((f) => f.type.startsWith('image/'));
          if (imgs.length) { ev.preventDefault(); send(imgs); }
        });
        const useKey = () => {
          const k = keyIn.value.trim();
          if (!k) return;
          Refs.setKey(k); keyIn.value = ''; keyRow.hidden = true;
          const w = st.waiting.splice(0); send(w);
        };
        el.querySelector('.ci-key-go').addEventListener('click', useKey);
        keyIn.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); useKey(); } });
        list.addEventListener('click', (ev) => {
          const x = ev.target.closest('.ci-ref-x');
          if (x) { st.urls.splice(+x.dataset.i, 1); draw(); }
        });
        const clr = el.querySelector('.ci-note-clear');
        if (clr) clr.addEventListener('click', () => { ta.value = ''; st.urls = []; save(); });
        ta.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) save(); });
        setTimeout(() => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); });   // after the dialog focused Save
        box = ta;
        draw();
      }
    });
    st.closed = true; st.saved = yes;
    const gone = yes ? old.concat(st.added).filter((u) => !st.urls.includes(u)) : st.added;
    gone.forEach((u) => Refs.remove(u));
    if (yes) Notes.set(id, box.value, st.urls);
    return yes;
  }

  global.MosjesCardNotePop = { open, rowHtml };
})(window);
