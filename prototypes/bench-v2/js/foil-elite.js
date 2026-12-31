/* The "Elite" foil (id coderegen; Gandalf, 30 and 31 Dec 2026: "Coderegen", later "name this foil Elite"): code in the card's own
   title font lies over the picture, still as a night sky, with hidden texts and a 1337 on every card; near the mouse a text decodes.
   Only cards with "foil": "coderegen" in deck.json come in it (Elites). Our own shader.
   - layer(card, artUrl) gives the <canvas> that FINISH.coderegen (js/mosjes-cards.js) puts inside .art. It lies over the fades
     (css/finish-elite.css) and draws them itself, so 1337 is as bright low on the card as at the top.
   - One hidden WebGL canvas draws every card and copies the result into that card's own 2D canvas. It is made at the first Elite card.
   - A card stands still (drawn once) unless it is .mc.anim, its .holo-3d is .live (js/holo.js), or it is the one big card on screen or
     in a display case. The loop stops when nothing moves. Animations off or reduced motion: always still.
   - The code in the name of Elites is drawn by js/foil-elite-name.js, from the same loop.
   - No WebGL, no art or a lost context: the canvas stays empty and the plain art shows. */
(function (global) {
  'use strict';
  const STRENGTH = .6;   // Soft
  const BIG = '.coll-view-card, .detail-stage, .cz-card, .sell-stage, .vf';   // the big one-card views and the display case (css/fx-foil.css)
  const MAX_W = 460, FRAME_MS = 32, MAX_TEX = 24, ART_W = 720, STILL_T = 12;   // the still picture; a card that starts to move goes on from there

  const COMMON = `
precision highp float;
varying vec2 v; uniform sampler2D uTex, uGly, uWrd; uniform vec2 uM, uK, uO; uniform float uT, uS, uH, uR, uQ; uniform vec3 uC; uniform vec4 uA; uniform float uV, uI; uniform vec4 uL, uW0, uW1, uW2; uniform vec3 uF; uniform vec4 uNm;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h2(p);return vec2(n,h2(p+n+17.3));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+11.7;a*=.5;}return s/.9375;}
vec3 art(vec2 u){return texture2D(uTex,clamp(u,.002,.998)*uK+uO).rgb;}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
float md(vec2 u){vec2 d=(u-uM)*vec2(1,uR);return length(d);}
/* the clean spot at the pointer: a long bell-shaped fade, so you never see a circle (Gandalf, 23 Dec) */
float calm(vec2 u){float d=md(u)/.27;return exp(-d*d)*uH;}
vec3 fire(float x){x=clamp(x,0.,1.);return vec3(smoothstep(0.,.45,x),smoothstep(.22,.8,x)*.92,smoothstep(.65,1.,x)*.8);}
float sparks(vec2 u,float n,float sp){vec2 q=u*vec2(n,n*uR*.55);q.y+=uT*sp;q.x+=sin(q.y*1.3+uT)*.25;vec2 c=floor(q),r=h22(c);
  float on=step(.62,h2(c+3.1));vec2 d=(fract(q)-.2-.6*r)*vec2(1.,.55);return on*smoothstep(.075,.0,length(d))*(.55+.45*sin(uT*7.+r.x*40.));}
`;
  const SHADERS = {
    /* matrix */
    coderegen: `void main(){vec2 u=v;
  /* Gandalf, 30 Dec: the columns line up with the left edge of the cost and of the card name (uA = columns across, shift,
     the cost's column, the name's column, measured on the card), and 1337 starts in one of those two columns. */
  float N=uA.x>1.?uA.x:36.;vec2 g=u*vec2(N,N*uR*.8)+vec2(uA.y,0.);vec2 c=floor(g),f=fract(g);
  /* Gandalf, 30 Dec: the code stands still (T = one fixed moment) and glimmers like Wavey: a band of light slides over it,
     with the tilt or by itself; uC = the colour of the card's type. */
  /* Gandalf, 30 Dec, 23:47: the lit letters must change too, "like the code rain but very subtle, like stars in the night sky", slowly,
     and never overpower the other cards in the vault. So T creeps (a lit trail needs about a minute to pass), a letter fades in and
     out, swaps for another one while it is dark, and a few letters sparkle on their own. uI: 0 still, 1 and 2 this, 3 a bit livelier. */
  float slow=uI<.5?0.:uI>2.5?.14:.07,tq=uT+uQ*3.1,T=12.+tq*slow;   /* tq: every card on its own moment, so a page of cards never moves in step */float sp=.25+.55*h1(c.x+2.);float r=fract(c.y/(N*uR*.8)*.9-T*sp*.42+h1(c.x*3.7));
  float edge=uI<.5?1.:smoothstep(1.,.94,r);float head=uI<.5?smoothstep(.965,.99,r):smoothstep(.88,.93,r)*edge*.6;r*=edge;
  float cs=tq*(uI>2.5?.09:.05)*(.6+.8*h2(c+5.))+h2(c+6.)*9.,cf=fract(cs),dip=uI<.5?1.:smoothstep(0.,.09,cf)*smoothstep(1.,.91,cf);
  float id=floor(h2(c+(uI<.5?floor(12.*(1.+5.*h2(c))):floor(cs)+3.)*.37)*64.);
  float star=uI<.5?0.:pow(max(0.,sin(tq*(.22+.3*h2(c+7.))+h2(c+8.)*6.2832)),40.)*step(.55,h2(c+4.));
vec2 cell=vec2(mod(id,8.),floor(id/8.));
  /* Gandalf, 30 Dec: every card hides 1337 somewhere, across (4 columns) or down (4 rows); uQ = the card's own number.
     The glyph sheet has the digits at 26..35. Before that the three hidden words, across or down, at spots from place(): they
     only swap the signs, so they are no brighter than the code round them. */
  float rows=N*uR*.8,blank=0.,wd=0.,pk=0.,wi=0.;
  /* Gandalf, 30 Dec, 23:16: a small animation while nobody touches the card, in the same theme. 23:17: "do the 1337 and the words randomly loop that effect and maybe light up some
     columns with the green/yellow/blue", "decode + some variants". So a random text decodes itself, the 1337 rolls at random moments, and
     uI = what comes with it: 1 columns light up, 2 drops of light fall, 3 nothing more, 4 drops and single letters that flip. */
  float idle=1.-uH,ti=uT+uQ*1.37,per=uI>2.5?9.:15.,kc=floor(ti/per),tc=ti-kc*per-h1(kc+uQ+5.)*(per-5.),turn=floor(h1(kc*1.9+uQ)*3.),
    self=uI>.5&&abs(uI-2.)>.5?smoothstep(0.,1.8,tc)*(1.-smoothstep(3.2,4.8,tc))*(uI>2.5?.9:.75)*idle:0.;
  for(int w=0;w<3;w++){vec4 W=w==0?uW0:w==1?uW1:uW2;   /* column, row, which text, its length: above 0 = across, below 0 = down (Gandalf, 30 Dec: no diagonal); placed by place() */
    vec2 wr=c-W.xy;bool wh=W.w>0.;float wk=wh?wr.x:wr.y,wo=wh?wr.y:wr.x;
    /* Gandalf, 30 Dec, 23:01: a hidden text turns pink when the mouse (or finger) comes near any part of it, the whole text at
       once; the light round the mouse stays as it is (23:13: "it shouldn't decrease lightups around the mouse"). Nothing changes behind the signs. */
    float wn=abs(W.w)-1.;
    vec2 mg=uM*vec2(N,rows)+vec2(uA.y,0.)-W.xy-.5;float al=clamp(wh?mg.x:mg.y,0.,wn);
    float rv=W.z>-.5?smoothstep(.21,.1,length((mg-(wh?vec2(al,0.):vec2(0.,al)))/vec2(N,N*.8)))*uH:0.;if(W.z>-.5&&abs(turn-float(w))<.5)rv=max(rv,self);
    if(W.z>-.5&&wk>-.5&&wk<15.5&&abs(wo)<.5){vec4 t=texture2D(uWrd,vec2((wk+.5)/16.,(W.z+.5)/64.));
      if(t.g>.25){wd=1.;pk=rv;wi=wk;}if(t.g>.75)id=floor(t.r*255.+.5);else if(t.g>.25)blank=1.;
      /* the signs roll and stop one by one, from the first letter to the last */
      if(uV>3.5&&t.g>.75&&rv>.04&&rv<.2+.75*wk/max(1.,wn))id=floor(h2(c+floor(uT*16.))*36.);}}
  /* Gandalf, 30 Dec: 1337 stays out of the description box (uF.z = where that box starts). Across: above the box, in the cost's
     or the name's column. Down: the same, or in the margin left of the text, anywhere down to the bottom. */
  bool hz=uL.z>.5;vec2 rel=c-uL.xy;
  float lift=0.;
  if(wd<.5)lift=star*.5*idle;
  float k=hz?rel.x:rel.y,off=hz?rel.y:rel.x,leet=step(-.5,k)*step(k,3.5)*step(abs(off),.5);
  float dg=k<.5?27.:k<2.5?29.:33.,lp=uI>2.5?11.:19.,lk=floor(ti/lp),tl=ti-lk*lp-h1(lk+uQ+2.)*(lp-3.);
  if(uI>.5&&abs(uI-2.)>.5&&tl>0.&&tl<.5+.38*k&&k>-.5)dg=26.+floor(h2(vec2(k,floor(ti*13.)))*10.);   /* the numbers roll and stop one by one on 1337 */
  id=mix(id,dg,leet);blank*=1.-leet;cell=vec2(mod(id,8.),floor(id/8.));r=max(r,max(leet,wd*.42));head=max(head,leet*.55);   /* word signs get the code's middle brightness so the whole word can be read, never more */
  /* 23:13: "50% less heavy": the shake and the extra light on the text are half of the first try, and nothing round it dims. */
  /* Gandalf, 30 Dec, 23:03: near the mouse the letters gently shake and lighten up in the card's own colour. uV = which idea:
     0 pink, 1 the text shakes, 2 a wave runs through the text, 3 every letter near the mouse shakes, 4 the text decodes. */
  float nr=md(u)/.26;nr=exp(-nr*nr)*uH*(1.-leet);float ph=h2(c+3.)*6.2832;
  vec2 jt=vec2(sin(uT*21.+ph),cos(uT*17.+ph*1.7));
  float hop=max(0.,sin(uT*5.-wi*.55));hop*=hop;
  vec2 mv=uV>.5&&uV<1.5?jt*.038*pk:uV>1.5&&uV<2.5?vec2(0.,.085*hop*pk):uV>2.5&&uV<3.5?jt*.038*max(nr,pk):vec2(0.);
  f=clamp(f+mv,0.,1.);
  /* no code behind the name (uNm = its columns and rows) */
  float inNm=step(.5,uNm.z)*step(uNm.x-.5,c.x)*step(c.x,uNm.z+.5)*step(uNm.y-.5,c.y)*step(c.y,uNm.w+.5);
  float gl=(1.-inNm)*texture2D(uGly,(cell+vec2(.06)+f*.88)/8.).r*(1.-blank)*mix(dip,1.,max(wd,leet));
  vec3 a=art((c+.5)/vec2(N,N*uR*.8));float l=lum(a);
  vec3 tint=mix(uC,normalize(a+.05)*1.35,.1);
  float d=(u.x+u.y*uR*.55)-(uM.x+uM.y*uR*.55);
  float band=exp(-d*d*11.)+.45*exp(-(d-.62)*(d-.62)*16.)+.45*exp(-(d+.62)*(d+.62)*16.);
  float tw=.75+.25*sin(uT*1.7+h2(c)*6.2832);   /* each sign twinkles a little inside the band */
  vec3 base=art(u)*mix(1.,.72,min(1.,uS));
  /* Gandalf, 30 Dec: under the mouse the glimmer is much stronger: every sign there lights up and runs through colours. */
  float dn=md(u)/.3,near=exp(-dn*dn)*uH;
  vec3 rb=.5+.5*cos(6.2832*(h2(c)*.6+u.y*1.2-uT*.35+vec3(0.,.33,.67)));
  vec3 own=mix(uC,vec3(1.),.18);if(uV>.5){rb=own;}   /* ideas 1 to 4: no rainbow, only the card's own colour */
  vec3 tn=mix(tint,rb*1.25,near*.85);
  vec3 m=(tn*gl*(.1+1.05*pow(max(r,near),1.7))*(.6+.6*l)*2.3+mix(mix(vec3(1.),uC,.7),rb,near*.7)*gl*head*1.7)*uS*(.16+(uI<.5?1.5:mix(1.05,1.5,uH))*band*tw+2.1*near);
  m*=mix(mix(1.,.45,smoothstep(.5,.68,u.y)),1.,leet);   /* softer behind the card text, but 1337 stays readable there */
  /* Gandalf, 30 Dec: "I can't find the 1337": it is always lit, white with a touch of the type colour, on a darker patch, also outside the light band */
  /* no shade behind 1337 at all: only the signs themselves are the highlight (Gandalf, 30 Dec, 22:15) */
  m=max(m,mix(uC,vec3(1.),.5*lift)*gl*lift*1.5*min(1.,uS));
  m+=mix(vec3(1.),uC,.25)*gl*leet*.95*min(1.,uS);
  pk*=1.-leet;
  vec3 o=1.-(1.-base)*(1.-min(m,1.));
  /* Gandalf, 30 Dec: 1337 must be as bright low on the card as at the top. This layer now lies over the card's two dark fades
     (uF = their heights), so it draws them itself, and leaves them out on 1337. */
  float ft=uF.x>0.?.6*clamp(1.-u.y/uF.x,0.,1.):0.,bt=uF.y>0.?clamp((u.y-1.+uF.y)/uF.y,0.,1.):0.;
  float fb=bt<.4?.45*bt/.4:.45+.37*(bt-.4)/.6;
  o*=mix((1.-ft)*(1.-fb),1.,leet*smoothstep(.15,.6,gl));{float a=smoothstep(.12,.5,gl)*pk;vec3 own2=mix(uC,vec3(1.),uV>1.5&&uV<2.5?.18+.3*hop:.3);o=uV<.5?mix(o,vec3(1.,.36,.76),a*.55):max(o,mix(o,own2,a*.8));}gl_FragColor=vec4(o,1.);}`
  };

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const layer = (card, artUrl) => (artUrl ? '<canvas class="fxc" data-fx="coderegen"' + (card.id === 'elites' ? ' data-codename' : '') + ' data-art="' + esc(artUrl) + '" data-pos="' + esc(card.artPos || '50% 30%') + '" aria-hidden="true"></canvas>' : '');

  /* ---- the one WebGL context (made at the first effect card, not before) ---- */
  const WORDS = ['JOHN GEPAKT', 'DAAAAGEN', 'DINGETJE TOCH?!', 'TE HARD GEGAAN', 'OH MY DAGEN', 'OH MY DAYS!', 'WAT DE FAKFAK', 'OKEEE LETS GO', 'WOLOLO', 'OULEH', 'VERKEERDE KANT', 'HELICOPTER', 'AIOIOIO', 'SKIFFA', 'MDMOS', 'PLOEZOE', 'STRAFFOE', 'BAFFOE', 'ZWAFFOE', 'AFFOE', 'JONKO', 'WIET', 'HET IS WIET', 'JANTJE', 'PIETER', 'JAMMERTJE GEPAKT', 'LAAT ME CHILLEN!', 'SHHH POPO KOMT!', 'KAN HET?!', 'JE WEET NIET', 'AFBLIJVEN!', 'JENSEN!', 'FRENSSEN!', 'BLENSEN!', 'TE HARD GAAN', 'BIJNA WELLOE', 'DIKKE TAKS', 'SLECHT GEZET', 'ZO IS NATUUR', 'HIER STAAT NIKS', 'WAT ZOEK JE?', 'IK ZIE JE WEL', 'NOG EEN PAKJE?', 'WEER EEN DUBBELE', 'WAAR IS MIJN 10?'];   // Gandalf, 30 Dec: hidden in the Coderegen code, never lit (max 16 signs each, max 4 words)
  let cv = null, gl = null, dead = false, glyphs = null, words = null; const progs = {}, tex = new Map();
  function shader(type, code) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error('foil-elite', gl.getShaderInfoLog(s)); return s; }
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
    c.fillStyle = '#fff'; c.font = '700 46px Sora, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    /* English letters (Gandalf, 30 Dec): A-Z at 0..25, 0-9 at 26..35, ? and ! at 36, 37, then A-Z again so letters are most common */
    const s = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789?!ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (let i = 0; i < 64; i++) c.fillText(s[i % s.length], i % 8 * 64 + 32, (i >> 3) * 64 + 35);
    glyphs = texture(a);
    /* the code uses the card's own title font (Gandalf, 31 Dec, 04:34: no new fonts); draw the signs again once it has loaded */
    if (document.fonts && !document.fonts.check('700 46px Sora')) document.fonts.load('700 46px Sora').then((l) => { if (l.length && !dead) { setup(); kick(); } });
    /* the hidden words: one row of 16 texels per word; red = which sign, green = 255 a sign, 128 a space, 0 past the end */
    const px = new Uint8Array(16 * 64 * 3);
    WORDS.forEach((w, y) => [...w].forEach((ch, x) => { const k = s.indexOf(ch), o = (y * 16 + x) * 3; px[o] = Math.max(0, k); px[o + 1] = k < 0 ? 128 : 255; }));
    words = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, words); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 16, 64, 0, gl.RGB, gl.UNSIGNED_BYTE, px);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]));
  }
  function prog(id) {   // each shader is built the first time a card needs it
    if (progs[id]) return progs[id];
    const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0,1);}'));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, COMMON + SHADERS[id])); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    const u = {}; ['uTex', 'uGly', 'uWrd', 'uM', 'uK', 'uO', 'uT', 'uS', 'uH', 'uR', 'uC', 'uQ', 'uA', 'uF', 'uNm', 'uV', 'uI', 'uL', 'uW0', 'uW1', 'uW2'].forEach((n) => { u[n] = gl.getUniformLocation(p, n); });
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
  const pick = (q) => { const n = WORDS.length, a = q * 7 % n, b = (a + 1 + q * 5 % (n - 1)) % n; let c = q * 11 % n; while (c === a || c === b) c = (c + 1) % n; return [a, b, c]; };   // three different texts per card
  /* Where 1337 and the three texts go, in code columns and rows. Free = not under the cost, the name or the description, and
     never touching each other. Same card, same spots. */
  function place(o, R) {
    const c = o.c, cr = c.getBoundingClientRect(), al = o.al && o.al[0] > 1 ? o.al : null, N = al ? al[0] : 36, sh = al ? al[1] : 0, rows = N * R * .8;
    let sd = o.q * 9301 + 49297; const rnd = () => { sd = (sd * 16807 + 11) % 2147483647; return sd / 2147483647; };
    const boxes = [], cell = (e, pad) => { if (!e || !cr.width) return; const b = e.getBoundingClientRect(); if (!b.width) return;
      boxes.push([Math.floor((b.left - cr.left) / cr.width * N + sh) - pad, Math.floor((b.top - cr.top) / cr.height * rows), Math.floor((b.right - cr.left) / cr.width * N + sh) + pad, Math.floor((b.bottom - cr.top) / cr.height * rows)]); };
    cell(o.mc.querySelector('.names'), 0); cell(o.mc.querySelector('.cost'), 0);
    const bot = Math.floor((o.fd && o.fd[2] > 0 ? o.fd[2] : .6) * rows) - 1, c0 = Math.ceil(sh), c1 = Math.floor(N + sh) - 1;
    const free = (x0, y0, x1, y1) => boxes.every((b) => x1 < b[0] || x0 > b[2] || y1 < b[1] || y0 > b[3]);
    const put = (n, hz, cols, last) => { for (let i = 0; i < 400; i++) { const x = cols ? cols[Math.floor(rnd() * cols.length)] : c0 + Math.floor(rnd() * (c1 - c0 + 1)), y = 1 + Math.floor(rnd() * last), x1 = hz ? x + n - 1 : x, y1 = hz ? y : y + n - 1;
      if (x < 0 || x1 > c1 || y1 > last || !free(x, y, x1, y1)) continue; boxes.push([x - 1, y - 1, x1 + 1, y1 + 1]); return [x, y]; } return null; };
    /* 1337: across or down in the cost's or the name's column, or down in the margin left of the text (all the way to the bottom) */
    const lm = rnd(), hz = lm < .4, mg = lm > .7 && al, cols = al ? (mg ? [Math.max(0, Math.min(al[2], al[3]) - 1)] : [al[2], al[3]]) : null;
    const l = put(4, hz, cols, mg ? Math.floor(rows) - 2 : bot) || [2, 8]; o.lp = [l[0], l[1], hz ? 1 : 0, 0];
    /* the longest text first, it has the fewest spots; if one way has no room, try the other */
    o.wp = pick(o.q).sort((a, b) => WORDS[b].length - WORDS[a].length).map((i) => { const n = WORDS[i].length, h = rnd() < .5; let g = h, at = put(n, g, null, bot); if (!at) { g = !h; at = put(n, g, null, bot); } return at ? [at[0], at[1], i, g ? n : -n] : [0, 0, -1, 0]; });
  }
  /* The columns and rows behind the name's letters. */
  function nameBox(o, R) {
    const n = o.mc.querySelector('.n1'), cr = o.c.getBoundingClientRect(); if (!n || !n.firstChild || !cr.width) return null;
    const g = document.createRange(); g.selectNodeContents(n); const b = g.getBoundingClientRect(), N = o.al && o.al[0] > 1 ? o.al[0] : 36, sh = o.al && o.al[0] > 1 ? o.al[1] : 0, rows = N * R * .8;
    return [Math.floor((b.left - cr.left) / cr.width * N + sh), Math.floor((b.top - cr.top) / cr.height * rows), Math.floor((b.right - cr.left) / cr.width * N + sh), Math.floor((b.bottom - cr.top) / cr.height * rows)];
  }
  function draw(o, t) {
    const c = o.c, bw = c.clientWidth, bh = c.clientHeight; if (!bw || !o.t || dead) return;
    const w = Math.min(MAX_W, Math.round(bw * Math.min(2, global.devicePixelRatio || 1))), h = Math.round(w * bh / bw), R = bh / bw;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
    if (o.bw !== bw && o.mc) {   // where the cost and the card name start, as a part of the card's width
      o.bw = bw; const cr = c.getBoundingClientRect(), at = (q) => { const e = o.mc.querySelector(q); return e && cr.width ? (e.getBoundingClientRect().left - cr.left) / cr.width : -1; };
      const fh = (q) => { const e = o.mc.querySelector(q); return e && bh ? e.offsetHeight / bh : 0; }; o.fd = [fh('.fade-top'), fh('.fade-bottom'), (() => { const e = o.mc.querySelector('.body'), r = c.getBoundingClientRect(); return e && r.height ? (e.getBoundingClientRect().top - r.top) / r.height : 0; })()];
      const xt = at('.names'), xc = at('.cost') < 0 ? xt : at('.cost');
      if (xt <= 0 || xt > .6) o.al = [0, 0, 0, 0];
      else { const lo = Math.min(xc, xt), d = Math.abs(xt - xc), n = Math.round(d * 36), N = n > 0 ? n / d : 36, sh = Math.ceil(lo * N) - lo * N; o.al = [N, sh, Math.round(xc * N + sh), Math.round(xt * N + sh)]; }
      place(o, R); o.nm = nameBox(o, R);
    }
    const pr = prog(c.dataset.fx), p = pr.p, u = pr.u, kx = Math.min(1, o.t.ar / R), ky = Math.min(1, R / o.t.ar);   // same crop as object-fit: cover
    gl.viewport(0, 0, w, h); gl.useProgram(p);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, words); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, glyphs); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.t.t);
    gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uGly, 1); if (u.uWrd) gl.uniform1i(u.uWrd, 2); gl.uniform2f(u.uM, o.x, o.y); gl.uniform2f(u.uK, kx, ky);
    gl.uniform2f(u.uO, (1 - kx) * o.pos[0], (1 - ky) * o.pos[1]); gl.uniform1f(u.uT, t); gl.uniform1f(u.uS, STRENGTH);
    gl.uniform1f(u.uH, o.h); if (u.uC) gl.uniform3f(u.uC, o.col[0], o.col[1], o.col[2]); if (u.uQ) gl.uniform1f(u.uQ, o.q); if (u.uV) gl.uniform1f(u.uV, o.v); if (u.uI) gl.uniform1f(u.uI, quiet() ? 0 : o.i); if (u.uL) { const W = o.wp || [[0, 0, -1, 0], [0, 0, -1, 0], [0, 0, -1, 0]]; gl.uniform4f(u.uL, ...(o.lp || [2, 8, 1, 0])); W.forEach((w, i) => gl.uniform4f(u['uW' + i], ...w)); } if (u.uA) gl.uniform4f(u.uA, ...(o.al || [0, 0, 0, 0])); if (u.uF) gl.uniform3f(u.uF, ...(o.fd || [0, 0, 0])); if (u.uNm) gl.uniform4f(u.uNm, ...(o.nm || [0, 0, 0, 0])); gl.uniform1f(u.uR, R); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    c.getContext('2d').drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h); o.drawn = true; o.w = bw;
    if ('codename' in c.dataset && global.MosjesFoilEliteName) global.MosjesFoilEliteName.draw(o.mc, t);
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
      if (move) { o.clk += dt; o.sk = !o.sk; if (hot || o.sk || !o.drawn) draw(o, o.clk); busy = true; }   /* a card without the mouse on it draws every other frame, half the work */
       else if (!o.drawn || o.moved || o.w !== c.clientWidth || hot) { o.clk = STILL_T; draw(o, STILL_T); }
      o.moved = move;
    });
    if (busy) kick();
  }
  /* The colour of the card's type, made bright enough to glow: its frame line (Piecie, Snelle, Place, Special Energy, Basic
     Energy) or a Mosje's own type; the old matrix green when a card has neither. */
  function typeCol(mc) {
    const cs = mc ? getComputedStyle(mc) : null; let v = cs ? cs.getPropertyValue('--line').trim() : '';
    const t = mc && (mc.className.match(/\bt-(Physical|Digital|Creative)\b/) || [])[1];
    if ((!v || v === 'transparent') && t) v = cs.getPropertyValue('--t-' + t.toLowerCase()).trim();
    const m = /^#([0-9a-f]{6})$/i.exec(v); if (!m) return [.12, 1, .42];
    const rgb = [0, 2, 4].map((i) => parseInt(m[1].substr(i, 2), 16) / 255), k = 1 / Math.max(.01, ...rgb);
    return rgb.map((x) => Math.min(1, x * k * .94 + .06));
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }
  function scan(root) {
    (root.matches && root.matches('canvas.fxc') ? [root] : root.querySelectorAll ? root.querySelectorAll('canvas.fxc') : []).forEach((c) => {
      if (items.has(c) || !SHADERS[c.dataset.fx]) return;
      /* i 1 = Night sky, Gandalf's pick for no mouse (31 Dec, 02:53); v 4 = Decode, the pick for the hover (30 Dec, 23:15) */
      items.set(c, { c, i: 1, v: 4, big: !!c.closest(BIG), q: [...c.dataset.art].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 997, 7), col: typeCol(c.closest('.mc')), mc: c.closest('.mc'), box: c.closest('.holo-3d'), pos: c.dataset.pos.split(' ').map((v) => parseFloat(v) / 100), x: 1.25, y: .45, h: 0, clk: STILL_T, ph: (seq++ % 7) * 1.7, seen: false }); io.observe(c); });
  }
  function start() { scan(document); new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) scan(n); }))).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('pointermove', () => { if (items.size) kick(); }, { passive: true }); addEventListener('resize', () => { if (items.size) kick(); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  global.MosjesFoilElite = { layer, WORDS };
})(window);
