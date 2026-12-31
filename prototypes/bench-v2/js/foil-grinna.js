/* The "Grinna" foil (Gandalf, 29 Dec 2026; "Korrel" in the foil library of 23 Dec, strength Soft): the picture in dots, with
   patches that keep clearing. Only Alt Arts come in it. Our own shader.
   - layer(card, artUrl) gives the <canvas> that FINISH.grinna (js/mosjes-cards.js) puts inside .art, over the <img>, under
     the fades: name, cost, text and frame stay sharp.
   - One hidden WebGL canvas draws every card and copies the result into that card's own 2D canvas, so the page needs 1 WebGL
     context however many cards it shows. It is made at the first Grinna card, never before.
   - A card stands still (drawn once) unless it is .mc.anim, its .holo-3d is .live (js/holo.js), it is the one big card on
     screen, or it is in a display case. The loop stops when nothing moves.
   - No WebGL, no art or a lost context: the canvas stays empty and the plain art shows. */
(function (global) {
  'use strict';
  const STRENGTH = .6;   // Soft
  const BIG = '.coll-view-card, .detail-stage, .cz-card, .sell-stage, .vf';   // the big one-card views and the display case (css/fx-foil.css)
  const MAX_W = 460, FRAME_MS = 32, MAX_TEX = 24, ART_W = 720, STILL_T = 12;   // the still picture; a card that starts to move goes on from there

  const COMMON = `
precision highp float;
varying vec2 v; uniform sampler2D uTex; uniform vec2 uM, uK, uO; uniform float uT, uS, uH, uR;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+11.7;a*=.5;}return s/.9375;}
vec3 art(vec2 u){return texture2D(uTex,clamp(u,.002,.998)*uK+uO).rgb;}
float md(vec2 u){vec2 d=(u-uM)*vec2(1,uR);return length(d);}
/* the clean spot at the pointer: a long bell-shaped fade, so you never see a circle (Gandalf, 23 Dec) */
float calm(vec2 u){float d=md(u)/.27;return exp(-d*d)*uH;}
`;
  const SHADERS = {
    grinna: `float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
  float b8(vec2 a){return b2(a*.25)*.0625+b2(a*.5)*.25+b2(a);}
  /* Gandalf, 23 Dec: less extreme, and random patches where the dots clear away. The patches come from noise that drifts in
     time, so they never repeat; their edge breaks up in the same dots. */
  void main(){vec2 u=v;float N=150.;vec2 g=floor(u*vec2(N,N*uR));vec2 q=(g+.5)/vec2(N,N*uR);
  vec3 a=pow(art(q),vec3(.9));float bay=b8(g),lv=3.;
  vec3 c=clamp(floor(a*lv+bay)/lv,0.,1.);c=mix(vec3(.055,.03,.11),vec3(1.,.97,.92),c);
  float n=fbm(q*vec2(2.6,2.6*uR)+vec2(uT*.11,-uT*.07))+.22*sin(uT*.31+6.*ns(vec2(uT*.13,3.)));
  float open=smoothstep(.40,.64,n);
  float dots=step(open*1.08,bay+.02);   /* 1 = dots here, 0 = the clean art */
  gl_FragColor=vec4(mix(art(u),c,dots*min(1.,.42+.5*uS)*(1.-calm(u))),1.);}`
  };

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const layer = (card, artUrl) => (artUrl ? '<canvas class="fxc" data-fx="grinna" data-art="' + esc(artUrl) + '" data-pos="' + esc(card.artPos || '50% 30%') + '" aria-hidden="true"></canvas>' : '');

  /* ---- the one WebGL context (made at the first effect card, not before) ---- */
  let cv = null, gl = null, dead = false; const progs = {}, tex = new Map();
  function shader(type, code) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error('foil-grinna', gl.getShaderInfoLog(s)); return s; }
  function texture(src) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p[0], p[1])); return t; }
  function init() {
    if (gl || dead) return !!gl && !dead;
    cv = document.createElement('canvas'); gl = cv.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
    if (!gl) { dead = true; return false; }
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; });
    cv.addEventListener('webglcontextrestored', () => { dead = false; for (const k in progs) delete progs[k]; tex.clear(); setup(); items.forEach((o) => { o.t = null; o.want = null; o.drawn = false; }); kick(); });
    setup(); return true;
  }
  function setup() {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  function prog(id) {   // each shader is built the first time a card needs it
    if (progs[id]) return progs[id];
    const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0,1);}'));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, COMMON + SHADERS[id])); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    const u = {}; ['uTex', 'uM', 'uK', 'uO', 'uT', 'uS', 'uH', 'uR'].forEach((n) => { u[n] = gl.getUniformLocation(p, n); });
    return (progs[id] = { p, u });
  }
  function getArt(url) {
    if (tex.has(url)) { const v = tex.get(url); tex.delete(url); tex.set(url, v); return v; }   // newest last
    const v = new Promise((ok) => { const im = new Image(); im.onerror = () => ok(null);
      im.onload = () => { if (dead) return ok(null); const k = Math.min(1, ART_W / im.naturalWidth), c = document.createElement('canvas');
        c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        ok({ t: texture(c), ar: c.height / c.width }); };
      im.src = url; });
    tex.set(url, v);
    if (tex.size > MAX_TEX) { const old = tex.keys().next().value, p = tex.get(old); tex.delete(old);
      p.then((x) => { if (!x) return; items.forEach((o) => { if (o.t === x) { o.t = null; o.want = null; } }); gl.deleteTexture(x.t); }); }
    return v;
  }

  /* ---- the cards ---- */
  const items = new Map(); let raf = 0, last = 0, seq = 0;
  const quiet = () => document.documentElement.dataset.anim === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = new IntersectionObserver((es) => { es.forEach((e) => { const o = items.get(e.target); if (o) o.seen = e.isIntersecting; }); kick(); }, { rootMargin: '80px' });
  function draw(o, t) {
    const c = o.c, bw = c.clientWidth, bh = c.clientHeight; if (!bw || !o.t || dead) return;
    const w = Math.min(MAX_W, Math.round(bw * Math.min(2, global.devicePixelRatio || 1))), h = Math.round(w * bh / bw), R = bh / bw;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
    const pr = prog(c.dataset.fx), p = pr.p, u = pr.u, kx = Math.min(1, o.t.ar / R), ky = Math.min(1, R / o.t.ar);   // same crop as object-fit: cover
    gl.viewport(0, 0, w, h); gl.useProgram(p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.t.t);
    gl.uniform1i(u.uTex, 0); gl.uniform2f(u.uM, o.x, o.y); gl.uniform2f(u.uK, kx, ky);
    gl.uniform2f(u.uO, (1 - kx) * o.pos[0], (1 - ky) * o.pos[1]); gl.uniform1f(u.uT, t); gl.uniform1f(u.uS, STRENGTH);
    gl.uniform1f(u.uH, o.h); gl.uniform1f(u.uR, R); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    c.getContext('2d').drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h); o.drawn = true; o.w = bw;
  }
  function tick(ms) {
    raf = 0; if (ms - last < FRAME_MS - 4) { raf = requestAnimationFrame(tick); return; } const dt = Math.min(.1, (ms - last) / 1000); last = ms;
    let busy = false; const t = ms / 1000, still = quiet();
    items.forEach((o, c) => {
      if (!c.isConnected) { io.unobserve(c); items.delete(c); return; }
      if (!o.seen) return;
      if (!o.t) { if (!o.want && init()) { o.want = c.dataset.art; getArt(o.want).then((x) => { o.t = x; o.drawn = false; kick(); }); } return; }
      const hot = o.box && o.box.classList.contains('live'), move = !still && (hot || o.big || o.mc.classList.contains('anim'));
      let tx, ty;
      if (hot) { tx = (+o.box.style.getPropertyValue('--dzx') + 1) / 2; ty = (+o.box.style.getPropertyValue('--dzy') + 1) / 2; }
      else if (move) { tx = .5 + .3 * Math.sin(t * .55 + o.ph); ty = .42 + .24 * Math.cos(t * .43 + o.ph * 1.3); } else { tx = .7; ty = .3; }
      const k = move ? .14 : 1; o.x += (tx - o.x) * k; o.y += (ty - o.y) * k; o.h += ((hot ? 1 : 0) - o.h) * k;
      if (move) { o.clk += dt; draw(o, o.clk); busy = true; } else if (!o.drawn || o.moved || o.w !== c.clientWidth || hot) { o.clk = STILL_T; draw(o, STILL_T); }
      o.moved = move;
    });
    if (busy) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }
  function scan(root) {
    (root.matches && root.matches('canvas.fxc') ? [root] : root.querySelectorAll ? root.querySelectorAll('canvas.fxc') : []).forEach((c) => {
      if (items.has(c) || !SHADERS[c.dataset.fx]) return;
      items.set(c, { c, mc: c.closest('.mc'), box: c.closest('.holo-3d'), big: !!c.closest(BIG), pos: c.dataset.pos.split(' ').map((v) => parseFloat(v) / 100), x: 1.25, y: .45, h: 0, clk: STILL_T, ph: (seq++ % 7) * 1.7, seen: false }); io.observe(c); });
  }
  function start() { scan(document); new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) scan(n); }))).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('pointermove', () => { if (items.size) kick(); }, { passive: true }); addEventListener('resize', () => { if (items.size) kick(); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  global.MosjesFoilGrinna = { layer };
})(window);
