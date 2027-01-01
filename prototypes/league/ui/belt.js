/* League try-out: the belt, drawn. Gold plate, leather strap, one red stone per defence (8 fit). */
(function (G) {
  'use strict';
  const U = G.League.ui, SPOTS = [[200, 27], [252, 45], [276, 90], [252, 135], [200, 153], [148, 135], [124, 90], [148, 45]];
  U.belt = (rubies) => `<svg class="belt" viewBox="0 0 400 180" role="img" aria-label="Champion’s belt with ${rubies} rubies">
    <defs><linearGradient id="gold" x2="1" y2="1"><stop stop-color="#fff0b8"/><stop offset=".45" stop-color="#e3a93a"/><stop offset="1" stop-color="#8f5a12"/></linearGradient>
    <radialGradient id="ruby" cx=".35" cy=".3"><stop stop-color="#ffb3bd"/><stop offset=".4" stop-color="#f0213d"/><stop offset="1" stop-color="#7d0618"/></radialGradient></defs>
    <path d="M4 62Q100 40 200 40T396 62V118Q300 140 200 140T4 118Z" fill="#221a1c"/><path d="M12 69Q104 48 200 48T388 69M12 111Q104 132 200 132T388 111" fill="none" stroke="#5b4534" stroke-width="2" stroke-dasharray="6 5"/>
    ${[62, 338].map((x) => `<rect x="${x - 27}" y="58" width="54" height="64" rx="13" fill="url(#gold)"/><rect x="${x - 19}" y="66" width="38" height="48" rx="8" fill="#3a2410"/><path d="M${x} 74l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="url(#gold)"/>`).join('')}
    <ellipse cx="200" cy="90" rx="98" ry="84" fill="url(#gold)"/><ellipse cx="200" cy="90" rx="58" ry="46" fill="#3a2410"/>
    <path d="M168 104l-6-32 20 13 18-25 18 25 20-13-6 32z" fill="url(#gold)"/><rect x="168" y="109" width="64" height="8" rx="3" fill="url(#gold)"/>
    ${SPOTS.map(([x, y], n) => `<circle cx="${x}" cy="${y}" r="10" fill="${n < rubies ? 'url(#ruby)' : '#8a5a1a'}"/>`).join('')}</svg>`;
  U.rubies = (n) => (n ? n + (n === 1 ? ' ruby' : ' rubies') : 'No rubies yet');
})(window);
