/* League try-out: the few parts of the game's own app that the battle board asks for (profile pictures, mats, your menu). */
(function (G) {
  'use strict';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const MATS = ['mat-water', 'mat-fire'];               // blue is you, red is them
  const Pics = {
    faces: ['', ''],                                    // the Mosje on each side's picture (live.js)
    seat: (i, name, cls) => `<span class="av ${cls || ''}" aria-hidden="true"><img class="av-in" src="img/${Pics.faces[i]}.webp" alt="" draggable="false"></span>`,
    mat: (i) => ` data-mat style="--mat:url('${new URL('cards/' + MATS[i] + '.webp', document.baseURI).href}')"`,
    who: (i, name, side) => `<span class="vs-who ${side}">${Pics.seat(i, name, 'av-vs')}<b>${esc(name)}</b></span>`
  };
  G.MosjesPics = Pics;
  G.MosjesMeMenu = { chip: () => '' };
})(window);
