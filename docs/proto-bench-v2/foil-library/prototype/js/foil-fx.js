/* Foil library: the six picture effects Gandalf picked on 23 Dec 2026 (strength Soft): Hittegolf, Brandgat, Storing,
   Coderegen, Plons, Korrel. Our own shaders, no code copied from the example sites.
   - layer(id, card, artUrl) gives the one <canvas> that FINISH.<id> puts inside .art, over the <img>, under the fades:
     name, cost, text and frame stay sharp.
   - One hidden WebGL canvas draws every card and copies the result into that card's own 2D canvas. So the page needs
     1 WebGL context, however many cards it shows (a browser allows about 8 to 16).
   - A card stands still (drawn once) unless it is .mc.anim or its .holo-3d is .live (js/holo.js). The loop stops when nothing moves.
   - The light comes from --dzx / --dzy / --o, which js/holo.js already sets.
   - No WebGL, no art or a lost context: the canvas stays empty and the plain art shows. */
(function (global) {
  'use strict';
  const STRENGTH = { hittegolf: .6, brandgat: .6, storing: .6, coderegen: .6, plons: .6, korrel: .6 };   // Soft = .6, Medium = 1, Strong = 1.5
  const MAX_W = 460, FRAME_MS = 32, MAX_TEX = 24, ART_W = 720, STILL_T = 7.3;

  const COMMON = `
precision highp float;
varying vec2 v; uniform sampler2D uTex, uGly; uniform vec2 uM, uK, uO; uniform float uT, uS, uH, uR;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h2(p);return vec2(n,h2(p+n+17.3));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+11.7;a*=.5;}return s/.9375;}
vec3 art(vec2 u){return texture2D(uTex,clamp(u,.002,.998)*uK+uO).rgb;}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
float md(vec2 u){vec2 d=(u-uM)*vec2(1,uR);return length(d);}
vec3 fire(float x){x=clamp(x,0.,1.);return vec3(smoothstep(0.,.45,x),smoothstep(.22,.8,x)*.92,smoothstep(.65,1.,x)*.8);}
float sparks(vec2 u,float n,float sp){vec2 q=u*vec2(n,n*uR*.55);q.y+=uT*sp;q.x+=sin(q.y*1.3+uT)*.25;vec2 c=floor(q),r=h22(c);
  float on=step(.62,h2(c+3.1));vec2 d=(fract(q)-.2-.6*r)*vec2(1.,.55);return on*smoothstep(.075,.0,length(d))*(.55+.45*sin(uT*7.+r.x*40.));}
`;
  const SHADERS = {
    /* heat */
    hittegolf: `void main(){vec2 u=v;float near=exp(-md(u)*3.5)*(.6+uH);
  float a=.034*uS*(mix(.25,1.,u.y)+near);
  vec2 q=vec2(u.x*7.,u.y*uR*5.+uT*1.5);
  vec2 o=vec2(fbm(q)-.5,(fbm(q+31.)-.5)*.6)*a*2.;
  vec3 c=vec3(art(u+o*1.12).r,art(u+o).g,art(u+o*.88).b);
  c*=mix(vec3(1.),vec3(1.22,.98,.74),.55+.45*u.y);
  c+=vec3(1.,.36,.06)*pow(u.y,3.)*.3*(.7+.6*fbm(vec2(u.x*3.,uT*.6)));
  float s=sparks(u,9.,.8)+sparks(u+.37,15.,1.3)*.7;c+=vec3(1.,.55,.16)*s*1.3;
  gl_FragColor=vec4(c,1.);}`,

    /* burn */
    brandgat: `void main(){vec2 u=v,p=u*vec2(1,uR);float n=fbm(p*5.)*.7+fbm(p*17.)*.3;
  vec2 e=min(u,1.-u)*vec2(1,uR);float ed=min(e.x,e.y)*1.5;
  float hole=md(u)*.95+.03;float f=min(ed,hole)+(n-.5)*.42;
  float amt=(.1+.02*sin(uT*.9)+.05*uH)*uS;float d=f-amt;
  vec3 c=art(u+vec2(0.,(n-.5)*.03*smoothstep(.12,0.,d)));
  float ch=smoothstep(.17,.015,d);c=mix(c,c*vec3(.42,.2,.09),ch);c*=1.-.75*smoothstep(.06,.01,d);
  float fl=.65+.6*fbm(p*9.+vec2(0,uT*1.4));
  float rim=smoothstep(.026,.0,abs(d-.004))*fl*(.45+.75*fbm(p*7.+3.));c=mix(c,fire(rim*1.05),clamp(rim*1.6,0.,1.));
  if(d<0.){float em=smoothstep(.52,.86,fbm(p*13.+vec2(uT*.12,uT*.3)))*smoothstep(-.2,0.,d);
    vec3 ash=vec3(.028,.02,.022)+vec3(.05)*fbm(p*30.);ash+=vec3(1.,.27,.04)*em*.85;c=mix(ash,fire(rim*1.05),clamp(rim*1.6,0.,1.));}
  c+=vec3(1.,.4,.08)*exp(-abs(d)*22.)*.32*fl;
  c+=vec3(1.,.6,.2)*sparks(u,12.,1.1)*smoothstep(.3,.0,d);
  gl_FragColor=vec4(c,1.);}`,

    /* glitch */
    storing: `void main(){vec2 u=v;float t=floor(uT*8.);float b=step(.62-.35*uH,h1(floor(uT*1.6)))*(.5+.5*h1(t+3.));
  float a=(.16+b)*uS;float row=floor(u.y*(9.+14.*h1(t)));float sl=step(.68,h2(vec2(row,t)));
  u.x+=(h2(vec2(row,t+9.))-.5)*.2*sl*a;
  vec2 bl=floor(u*vec2(6,11));float bk=step(.93-.05*b,h2(bl+t));u+=(h22(bl+t)-.5)*.16*bk*a;
  float s=(.007+.022*a+.012*exp(-md(v)*4.));vec3 c=vec3(art(u+vec2(s,0)).r,art(u).g,art(u-vec2(s,0)).b);
  if(bk*a>.45)c=mix(c,c.gbr,.75);
  c*=.9+.1*sin(v.y*uR*560.);c+=(h2(v*vec2(311,517)+t)-.5)*.1*a;gl_FragColor=vec4(c,1.);}`,

    /* matrix */
    coderegen: `void main(){vec2 u=v;float N=27.;vec2 g=u*vec2(N,N*uR*.8);vec2 c=floor(g),f=fract(g);
  float sp=.25+.55*h1(c.x+2.);float r=fract(c.y/(N*uR*.8)*.9-uT*sp*.42+h1(c.x*3.7));
  float trail=pow(r,2.6),head=smoothstep(.965,.99,r);
  float id=floor(h2(c+floor(uT*(1.+5.*h2(c)))*.37)*64.);vec2 cell=vec2(mod(id,8.),floor(id/8.));
  float gl=texture2D(uGly,(cell+vec2(.06)+f*.88)/8.).r;
  vec3 a=art((c+.5)/vec2(N,N*uR*.8));float l=lum(a);
  vec3 tint=mix(vec3(.12,1.,.42),normalize(a+.05)*1.35,.38);
  /* the art is the base (Gandalf, 23 Dec: "can't see the actual card art"); the code only lights up in the falling trails */
  vec3 base=art(u)*mix(1.,.6,min(1.,uS));
  vec3 m=tint*gl*(.1+1.05*pow(r,1.7))*(.6+.6*l)*uS*1.75+vec3(.75,1.,.85)*gl*head*uS*1.7;m*=mix(1.,.45,smoothstep(.5,.68,u.y));   /* softer behind the card text */
  float lens=smoothstep(.26,.1,md(u)+(fbm(u*9.+uT*.4)-.5)*.1)*uH;
  vec3 o=1.-(1.-base)*(1.-min(m,1.));gl_FragColor=vec4(mix(o,art(u),lens),1.);}`,

    /* ripple */
    plons: `void main(){vec2 u=v;vec2 q=(u-uM)*vec2(1,uR);float d=length(q);vec2 n=q/max(d,.001);
  float w=0.,A=0.;for(int i=0;i<3;i++){float ph=fract(uT*.27+float(i)/3.);float r=ph*1.35;float x=(d-r)*17.;float e=exp(-x*x*.16)*(1.-ph)*smoothstep(0.,.1,ph);w+=cos(x)*e;A+=sin(x)*e;}
  float bg=(fbm(u*vec2(4,4.*uR)+uT*.35)-.5)*.5;
  vec2 o=(n*A*.05+vec2(bg,bg*.7)*.03)*uS*(.75+.4*uH);
  vec3 c=vec3(art(u-o*1.2).r,art(u-o).g,art(u-o*.8).b);
  float sp=dot(n,normalize(vec2(-.6,-.8)))*A;c+=max(sp,0.)*vec3(.6,.75,.85)*.62*uS;c*=1.+min(sp,0.)*.4;gl_FragColor=vec4(c,1.);}`,

    /* dither */
    korrel: `float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
  float b8(vec2 a){return b2(a*.25)*.0625+b2(a*.5)*.25+b2(a);}
  void main(){vec2 u=v;float near=smoothstep(.42,.05,md(u))*(.4+.6*uH);float N=128./(.55+.45*uS);vec2 g=floor(u*vec2(N,N*uR));
  vec3 a=art((g+.5)/vec2(N,N*uR));a=pow(a,vec3(.82));float b=b8(g)-.47+.12*sin(uT*1.4+g.y*.09);
  float lv=mix(1.,3.,0.);vec3 c=floor(a*lv*1.12+b+.42);c=clamp(c/lv,0.,1.);
  vec3 dark=vec3(.055,.03,.11);c=mix(dark,vec3(1.,.96,.9),c);
  gl_FragColor=vec4(mix(c,art(u),near*.85),1.);}`
  };

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const layer = (id, card, artUrl) => (artUrl ? '<canvas class="fxc" data-fx="' + id + '" data-art="' + esc(artUrl) + '" data-pos="' + esc(card.artPos || '50% 30%') + '" aria-hidden="true"></canvas>' : '');

  /* ---- the one WebGL context (made at the first effect card, not before) ---- */
  let cv = null, gl = null, dead = false, glyphs = null; const progs = {}, tex = new Map();
  function shader(type, code) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error('foil-fx', gl.getShaderInfoLog(s)); return s; }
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
    const a = document.createElement('canvas'); a.width = a.height = 512; const c = a.getContext('2d'); c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#fff'; c.font = '700 50px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const s = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロOBBYMOSJES0123456789802';
    for (let i = 0; i < 64; i++) c.fillText(s[i % s.length], i % 8 * 64 + 32, (i >> 3) * 64 + 35);
    glyphs = texture(a);
  }
  function prog(id) {   // each shader is built the first time a card needs it
    if (progs[id]) return progs[id];
    const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0,1);}'));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, COMMON + SHADERS[id])); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    const u = {}; ['uTex', 'uGly', 'uM', 'uK', 'uO', 'uT', 'uS', 'uH', 'uR'].forEach((n) => { u[n] = gl.getUniformLocation(p, n); });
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
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, glyphs); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.t.t);
    gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uGly, 1); gl.uniform2f(u.uM, o.x, o.y); gl.uniform2f(u.uK, kx, ky);
    gl.uniform2f(u.uO, (1 - kx) * o.pos[0], (1 - ky) * o.pos[1]); gl.uniform1f(u.uT, t + o.ph); gl.uniform1f(u.uS, STRENGTH[c.dataset.fx]);
    gl.uniform1f(u.uH, o.h); gl.uniform1f(u.uR, R); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    c.getContext('2d').drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h); o.drawn = true; o.w = bw;
  }
  function tick(ms) {
    raf = 0; if (ms - last < FRAME_MS - 4) { raf = requestAnimationFrame(tick); return; } last = ms;
    let busy = false; const t = ms / 1000, still = quiet();
    items.forEach((o, c) => {
      if (!c.isConnected) { io.unobserve(c); items.delete(c); return; }
      if (!o.seen) return;
      if (!o.t) { if (!o.want && init()) { o.want = c.dataset.art; getArt(o.want).then((x) => { o.t = x; o.drawn = false; kick(); }); } return; }
      const hot = o.box && o.box.classList.contains('live'), move = !still && (hot || o.mc.classList.contains('anim'));
      let tx, ty;
      if (hot) { tx = (+o.box.style.getPropertyValue('--dzx') + 1) / 2; ty = (+o.box.style.getPropertyValue('--dzy') + 1) / 2; }
      else if (c.dataset.fx === 'brandgat') { tx = 1.25; ty = .45; }   // no pointer: no hole over a face, only the burning edges
      else if (move) { tx = .5 + .3 * Math.sin(t * .55 + o.ph); ty = .42 + .24 * Math.cos(t * .43 + o.ph * 1.3); } else { tx = .7; ty = .3; }
      const k = move ? .14 : 1; o.x += (tx - o.x) * k; o.y += (ty - o.y) * k; o.h += ((hot ? 1 : 0) - o.h) * k;
      if (move) { draw(o, t); busy = true; } else if (!o.drawn || o.moved || o.w !== c.clientWidth || hot) draw(o, STILL_T);
      o.moved = move;
    });
    if (busy) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }
  function scan(root) {
    (root.matches && root.matches('canvas.fxc') ? [root] : root.querySelectorAll ? root.querySelectorAll('canvas.fxc') : []).forEach((c) => {
      if (items.has(c) || !SHADERS[c.dataset.fx]) return;
      items.set(c, { c, mc: c.closest('.mc'), box: c.closest('.holo-3d'), pos: c.dataset.pos.split(' ').map((v) => parseFloat(v) / 100), x: 1.25, y: .45, h: 0, ph: (seq++ % 7) * 1.7, seen: false }); io.observe(c); });
  }
  function start() { scan(document); new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) scan(n); }))).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('pointermove', () => { if (items.size) kick(); }, { passive: true }); addEventListener('resize', () => { if (items.size) kick(); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  global.MosjesFoilFx = { ids: Object.keys(SHADERS), layer, STRENGTH };
})(window);
