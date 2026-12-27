/* The way in: a picture of the game's Home, where Daggoe Van Obby peeks up from below: "Hey, pssst". Say yes and you go down to
   the Underground ObbyCasino. A try-out of what Gandalf asked for on 27 Dec 2026; nothing here is in the real game. */
(function (G) {
  'use strict';
  const K = G.MGKit, S = G.MGSound, KEY = 'mosjes.minigames.door';
  let box = null, timers = [];
  const later = (ms, f) => timers.push(setTimeout(f, K.calm ? ms / 3 : ms));
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  function close() { stop(); if (box) box.remove(); box = null; }
  function open(inside) {
    close(); box = K.el('door');
    const way = K.el('way'), street = K.el('street'), under = K.el('under', '<small>Underground</small><b>ObbyCasino</b>'), dog = K.el('dog');
    const talk = K.el('talk', '<p></p><div></div>'), line = talk.firstChild, yes = K.el('btn yes', 'Show me', 'button'), no = K.el('btn', 'Not now', 'button');
    talk.lastChild.append(yes, no); street.append(dog, talk); way.append(street, under); box.append(way); document.body.append(box);
    talk.inert = true;
    const chat = (on) => { talk.classList.toggle('on', on); talk.inert = !on; };
    /* First only his ears, then all of him, then the offer. */
    function come(first) {
      dog.className = 'dog peek'; later(900, () => { dog.className = 'dog up nudge'; S.play('pop', 2); });
      later(1350, () => { line.textContent = first; yes.hidden = no.hidden = true; chat(true); });
      later(2700, () => { line.textContent = 'Wanna earn some quick cash?!'; yes.hidden = no.hidden = false; S.play('pop', 5); });
    }
    const leave = () => { chat(false); dog.className = 'dog duck'; };
    no.onclick = () => { stop(); leave(); later(4500, () => come('Psssst. Last chance...')); };
    yes.onclick = () => {
      S.unlock(); stop(); leave(); S.play('whoosh'); try { localStorage.setItem(KEY, '1'); } catch (e) { /* no storage here */ }
      later(250, () => box.classList.add('down')); later(1750, () => { box.classList.add('lit'); S.play('win', 2); });
      const enter = () => { stop(); inside(); if (box) box.classList.add('in'); later(550, close); };
      later(3500, enter); under.onclick = enter;
    };
    later(1200, () => come('Hey, pssst...'));
  }
  const seen = () => { try { return !!localStorage.getItem(KEY); } catch (e) { return true; } };
  G.MGDoor = { open, close, seen };
})(window);
