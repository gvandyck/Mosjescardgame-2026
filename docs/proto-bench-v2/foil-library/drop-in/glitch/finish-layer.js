/* From the local branch claude/three-foils-off-3d15d1, js/mosjes-cards.js. */
  /* Glitch: the art once per colour (red, green, blue), two strips that slide in a burst, and thin screen lines. */
  FINISH.glitch = function (card, artUrl) {
    if (!artUrl) return '';
    var img = '<img src="' + esc(artUrl) + '" alt="" style="object-position:' + esc(card.artPos || '50% 30%') + '">';
    return '<div class="gl" aria-hidden="true"><div class="gl-c gl-r">' + img + '</div><div class="gl-c gl-g">' + img + '</div><div class="gl-c gl-b">' + img + '</div>' +
      '<div class="gl-s gl-s1">' + img + '</div><div class="gl-s gl-s2">' + img + '</div><i class="gl-scan"></i></div>';
  };
