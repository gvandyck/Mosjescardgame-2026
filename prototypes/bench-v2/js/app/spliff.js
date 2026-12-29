/* Bench v2: "Buy me a spliff" with PayPal inside the game (Gandalf, 22 Dec 2026: "i want to give some free gradings for
   donating"). €4,20, or the small one with fewer gradings and its own extra (config spliff.small; 29 Dec), paid in PayPal's own window, with the player's account id on the payment
   (custom_id). After PayPal says paid, the game files spliffs/{orderId} { uid, at, done: false }; the 15-minute check
   (tools/paypal/spliffs.cjs) asks PayPal whether that payment is real, done, one of those prices and from this account, and only then adds
   `tickets` fast tickets (Instant grading). The game never adds tickets itself.
   Off while spliff.clientId is empty, or when not signed in online: then the leaf (js/app/coffee.js) just opens PayPal.me.
   MosjesSpliff.on() · open() · claim(orderId). Test: tests/proto-bench-v2/spliff.spec.js. */
(function (global, Save) {
  'use strict';
  const C = () => global.MosjesMarketConfig.spliff || {}, esc = (s) => global.Shell.esc(s);
  const online = () => Save.mode === 'cloud' && !!(Save.cloud && Save.cloud.api && Save.cloud.uid && Save.cloud.uid());
  const id = () => String(C().clientId || '').trim();
  const on = () => /^[A-Za-z0-9_-]{20,100}$/.test(id()) && online();
  let sdk = null;
  function load() {
    if (global.paypal && global.paypal.Buttons) return Promise.resolve(global.paypal);
    if (sdk) return sdk;
    sdk = new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = 'https://www.paypal.com/sdk/js?client-id=' + encodeURIComponent(id()) + '&currency=EUR&intent=capture&components=buttons&disable-funding=paylater,card';
      s.onload = () => ok(global.paypal); s.onerror = () => { sdk = null; no(new Error('paypal')); };
      document.head.appendChild(s);
    });
    return sdk;
  }
  /* The payment is done in PayPal: file it for the check. The order id is the document id, so one payment counts once. */
  function claim(orderId) {
    const A = Save.cloud.api();
    return A.fs.setDoc(A.fs.doc(A.db, 'spliffs/' + orderId), { uid: Save.cloud.uid(), at: A.fs.serverTimestamp(), done: false });
  }
  function toast(text) {
    const t = document.getElementById('toast');
    if (t) { t.textContent = text; t.hidden = false; setTimeout(() => { t.hidden = true; }, 7000); }
  }
  async function open() {
    const packs = [C(), C().small].filter(Boolean), money = (p) => '€' + String(p.euros).replace('.', ',');
    const gets = (p) => (p.signs ? p.signs + ' free signatures and ' : p.duure ? p.duure + ' Duure packs and ' : '') + p.tickets + ' Instant gradings' + (p.comets ? ' and a Comets boost' : '');
    let pick = packs[0], paying = pick;
    const shown = global.MosjesConfirm.open({ title: '🌿 Buy me a spliff', cancel: 'Close', safe: true,
      html: '<p class="sp-how">It keeps the game running. Thank you!</p><div class="sp-packs">' + packs.map((p, i) =>
          '<button type="button" class="sp-pack" data-sp-pack="' + i + '" aria-pressed="' + (p === pick) + '"><b>' + esc(money(p)) + '</b><span>' + esc(gets(p)) + '</span></button>').join('') + '</div>' +
        '<div class="sp-pay" data-sp-pay><p class="sp-wait">Loading PayPal…</p></div>',
      onOpen: (el) => {
        const yes = el.querySelector('[data-c=yes]'); if (yes) yes.remove();   // one button: Close (PayPal's own buttons pay)
        const box = el.querySelector('[data-sp-pay]'), all = [...el.querySelectorAll('[data-sp-pack]')];
        all.forEach((b) => b.addEventListener('click', () => {
          pick = packs[+b.dataset.spPack];
          all.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        }));
        load().then((pp) => pp.Buttons({
          style: { layout: 'vertical', shape: 'pill', label: 'pay', height: 44 },
          createOrder: (d, actions) => { paying = pick; return actions.order.create({   // the price is fixed once PayPal opens
            purchase_units: [{ amount: { currency_code: 'EUR', value: String(paying.euros) }, custom_id: Save.cloud.uid(), description: 'Spliff for the Mosjes game' }],
            application_context: { shipping_preference: 'NO_SHIPPING' } }); },
          onApprove: async (d, actions) => {
            const done = await actions.order.capture();
            if (!done || done.status !== 'COMPLETED') { toast('PayPal did not finish the payment. Nothing was paid.'); return; }
            if (paying.signs || paying.duure) global.MosjesSpliffExtras.remember(d.orderID);   // in the save first: it brings the extras later
            try { await global.MosjesSpliff.claim(d.orderID); } catch (e) { console.warn('[spliff]', e); }
            global.MosjesConfirm.close(false);
            toast('Thank you! Your ' + gets(paying) + ' arrive soon, mostly within 15 minutes.');
            global.MosjesSpliff.wait(paying);
          },
          onError: () => toast('PayPal did not work. Nothing was paid; try again later.')
        }).render(box).then(() => { const w = box.querySelector('.sp-wait'); if (w) w.remove(); }))
          .catch(() => { box.innerHTML = '<p class="sp-wait">PayPal did not load. Try again later.</p>'; });
      } });
    return shown;
  }
  /* The leaf in the top bar and on the Profile: with PayPal inside the game it opens the pop-up instead of PayPal.me. */
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest && ev.target.closest('a[data-coffee]');
    if (!a || !global.MosjesSpliff.on()) return;
    ev.preventDefault();
    open();
  });
  /* After a payment: the PayPal check (every ~15 min, often later) adds the Comets boost. Look every 5 minutes for an
     hour (1 small read each) and show the "You got a Comets boost" pop-up (js/app/comets-ui.js) as soon as it is there. */
  let waiting = 0;
  async function wait(p) {
    if (p && !p.comets) return waitTickets();
    const UI = global.MosjesCometsUI, Cm = global.MosjesComets;
    if (!UI || !Cm || waiting) return;
    waiting = -1;
    try { await Cm.load(true); } catch (e) { /* counted from 0 then */ }
    const before = Cm.got();
    let tries = 0;
    waiting = setInterval(async () => {
      tries++;
      try { await UI.check(); } catch (e) { console.warn('[spliff]', e); }
      if (Cm.got() > before || tries >= 12) { clearInterval(waiting); waiting = 0; }
    }, 5 * 60 * 1000);
  }

  /* The small one has no Comets boost: look the same way until the gradings are there, so the count on the Vault goes up. */
  let looking = 0;
  async function waitTickets() {
    const Tk = global.MosjesTickets, Ex = global.MosjesSpliffExtras;
    if (!Tk || looking) return;
    looking = -1;
    const read = async () => { try { return await Tk.load(); } catch (e) { return null; } };
    const before = await read();
    let tries = 0;
    looking = setInterval(async () => {
      tries++;
      const n = await read();
      await Ex.collect();
      if ((before != null && n > before && !Ex.waiting().length) || tries >= 12) { clearInterval(looking); looking = 0; }
    }, 5 * 60 * 1000);
  }

  global.MosjesSpliff = { on, open, claim, wait };
})(window, window.MosjesSave);
