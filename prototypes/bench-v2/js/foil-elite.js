/* The "Elite" foil (id coderegen; Gandalf, 30 and 31 Dec 2026: "Coderegen", later "name this foil Elite"): code in the card's own
   title font lies over the picture, still as a night sky, with three hidden texts; near the mouse a text decodes.
   Only cards with "coderegen" in their "foils" in deck.json come in it: The Protector (only the texts) and 1337. Our own shader.
   - THE CARD 1337 (id elites; data-codename, uX = 1; Gandalf, 31 Dec, 20:14: "1337 horizontally") has its own version: all the code
     is 1337 1337, written across. On hover every sign near the mouse warms up by itself and cools down slowly after (warm()), and a
     hidden text fades in. From 13:37 to 13:38 in Amsterdam a huge 1337 forms on it (minute1337()). No other card shows a 1337.
   - layer(card, artUrl) gives the <canvas> that FINISH.coderegen (js/mosjes-cards.js) puts inside .art. It lies over the fades
     (css/finish-elite.css) and draws them itself, so a lit sign is as bright low on the card as at the top.
   - One hidden WebGL canvas draws every card and copies the result into that card's own 2D canvas. It is made at the first Elite card.
   - A card stands still (drawn once) unless it is .mc.anim, its .holo-3d is .live (js/holo.js), it still cools down from a hover, or it
     is the one big card on screen or in a display case. The loop stops when nothing moves. Animations off or reduced motion: always still.
   - The code in the name of 1337 is drawn by js/foil-elite-name.js, from the same loop.
   - No WebGL, no art or a lost context: the canvas stays empty and the plain art shows. */
(function (global) {
  'use strict';
  const STRENGTH = .6;   // Soft
  const BIG = '.coll-view-card, .detail-stage, .cz-card, .sell-stage, .vf';   // the big one-card views and the display case (css/fx-foil.css)
  const MAX_W = 460, BIG_W = 760, FRAME_MS = 32, MAX_TEX = 24, ART_W = 720, STILL_T = 12;   // the still picture; a card that starts to move goes on from there

  const COMMON = `
precision highp float;
varying vec2 v; uniform sampler2D uTex, uGly, uWrd, uHt; uniform vec2 uM, uK, uO; uniform float uT, uS, uH, uR, uQ, uI, uX, uE, uP; uniform vec3 uC, uF, uB3; uniform vec4 uA, uW0, uW1, uW2, uNm;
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
    coderegen: `float big7(vec2 p){   /* the huge 1337, drawn in code cells: 30 wide, 10 high */
  if(p.x<0.||p.y<0.||p.x>29.5||p.y>9.5)return 0.;float n=floor(p.x/8.);vec2 q=floor(vec2(p.x-n*8.,p.y)/2.);if(q.x>2.5)return 0.;
  if(n<.5)return max(step(abs(q.x-1.),.1),max(step(3.5,q.y),step(q.x,.1)*step(abs(q.y-1.),.1)));
  if(n<2.5)return max(step(1.5,q.x),step(mod(q.y,2.),.5));return max(step(1.5,q.x),step(q.y,.5));}
void main(){vec2 u=v;bool own=uX>.5;   /* own = the card 1337 */
  /* The columns line up with the left edge of the cost and of the card name (uA = columns across, shift, the cost's column, the
     name's column, measured on the card). */
  float N=uA.x>1.?uA.x:36.,rows=N*uR*.8;vec2 g=u*vec2(N,rows)+vec2(uA.y,0.),c=floor(g),f=fract(g);
  /* On 1337 every row is 1337 1337, shifted a random 0 to 3 signs; 20:16: "I still want the vertical code rain, very
     lightly": the light falls down every single column. Only near the mouse the four signs of one 1337 (cc) glow together. */
  vec2 cc=c;float o4=0.;if(own){o4=floor(h1(c.y*1.3+uQ)*4.);cc.x=floor((c.x+o4)/4.)*4.+1.;}
  /* Like stars in the night sky (Gandalf, 30 Dec, 23:47): a lit trail needs about a minute to pass, a sign fades out, swaps while it is
     dark and fades in, and a few sparkle on their own. tq: every card on its own moment. uI = 0: everything stands still. */
  float tq=uT+uQ*3.1,T=12.+(uI<.5?0.:tq*.07),sp=.25+.55*h1(c.x+2.),r=fract(c.y/rows*.9-T*sp*.42+h1(c.x*3.7));
  float edge=uI<.5?1.:smoothstep(1.,.94,r),head=uI<.5?smoothstep(.965,.99,r):smoothstep(.88,.93,r)*edge*.6;r*=edge;
  float cs=tq*.05*(.6+.8*h2(c+5.))+h2(c+6.)*9.,cf=fract(cs),dip=uI<.5?1.:smoothstep(0.,.09,cf)*smoothstep(1.,.91,cf);
  float id=floor(h2(c+(uI<.5?floor(12.*(1.+5.*h2(c))):floor(cs)+3.)*.37)*64.);
  float star=uI<.5?0.:pow(max(0.,sin(tq*(.22+.3*h2(c+7.))+h2(c+8.)*6.2832)),40.)*step(.55,h2(c+4.));
  /* The three hidden texts, across or down, at spots from place(). They only swap the signs, so they are no brighter than the code round
     them, until the mouse comes near: then the whole text decodes, from the first letter to the last. On the other Elite cards one also
     decodes by itself now and then. */
  float blank=0.,wd=0.,pk=0.,wi=0.,wl=1.,sw=1.,idle=1.-uH,ti=uT+uQ*1.37,kc=floor(ti/15.),tc=ti-kc*15.-h1(kc+uQ+5.)*10.,turn=floor(h1(kc*1.9+uQ)*3.),
    self=uI>.5&&!own?smoothstep(0.,1.8,tc)*(1.-smoothstep(3.2,4.8,tc))*.75*idle:0.;
  for(int w=0;w<3;w++){vec4 W=w==0?uW0:w==1?uW1:uW2;   /* column, row, which text, its length: above 0 = across, below 0 = down */
    vec2 wr=c-W.xy;bool wh=W.w>0.;float wk=wh?wr.x:wr.y,wo=wh?wr.y:wr.x,wn=abs(W.w)-1.;
    if(W.z>-.5&&wk>-.5&&wk<15.5&&abs(wo)<.5){vec4 t=texture2D(uWrd,vec2((wk+.5)/16.,(W.z+.5)/64.));
      if(t.g>.25){wd=1.;wi=wk;wl=wn;
        vec2 mg=uM*vec2(N,rows)+vec2(uA.y,0.)-W.xy-.5;float al=clamp(wh?mg.x:mg.y,0.,wn);
        pk=own?(w==0?uB3.x:w==1?uB3.y:uB3.z):max(smoothstep(.21,.1,length((mg-(wh?vec2(al,0.):vec2(0.,al)))/vec2(N,N*.8)))*uH,abs(turn-float(w))<.5?self:0.);
        if(t.g>.75){id=floor(t.r*255.+.5);if(!own&&pk>.04&&pk<.2+.75*wk/max(1.,wn))id=floor(h2(c+floor(uT*16.))*36.);}else blank=1.;}}}
  float lift=wd<.5?star*.5*idle:0.,hot=0.,away=0.,fill=0.;
  if(own){float q=mod(c.x+o4,4.),wid=id;id=q<.5?27.:q<2.5?29.:33.;   /* the sign sheet has the digits at 26..35 */
    /* a rolling sign swaps while it is dark, so nothing pops (Gandalf, 31 Dec, 20:03) */
    float rt=uT*6.5+h2(c+21.)*9.,rl=floor(h2(c+floor(rt))*36.),rs=smoothstep(0.,.35,fract(rt))*smoothstep(1.,.65,fract(rt));
    /* 13:37: the code rolls into a huge 1337, from left to right. uE = how much of it is there, uP = seconds since it started. */
    if(uE>.01){float x0=floor((N-30.)*.5+uA.y+.5),y0=floor(rows*.36)-5.,bg=big7(c-vec2(x0,y0)),st=.3+.045*(c.x-x0)+.35*h2(c+13.),e=mod(c.x-x0,4.);away=uE;
      if(uP<st&&(bg>.5||h2(c+17.)<.5*uE)){id=rl;sw=rs;}else if(bg>.5)id=e<.5?27.:e<2.5?29.:33.;
      hot=bg*uE*mix(.45,1.,smoothstep(st,st+.45,uP));if(bg>.5)sw*=smoothstep(0.,.12,abs(uP-st));fill=hot;}
    /* a hidden text, one letter after the other: the 1337 sign fades out, signs roll softly, the letter fades in. pk = how far it is */
    if(wd>.5){float q3=clamp(pk*1.6-.6*wi/max(1.,wl),0.,1.);
      float o1=1.-smoothstep(0.,.25,q3),o2=smoothstep(.25,.4,q3)*(1.-smoothstep(.58,.7,q3)),o3=smoothstep(.7,1.,q3);bool gap=blank>.5;blank=0.;
      if(gap||q3<.25)sw*=o1;else if(q3<.7){id=rl;sw=rs*o2*.7;}else{id=wid;sw=o3;}
      wd=gap?0.:q3;hot=max(hot*(1.-q3),q3<.25?0.:q3<.7?.4*o2:o3);pk=q3<.7?0.:o3;}
    dip=max(dip,hot);
    /* "in motion you clearly see a circle, I want it better integrated into the existing letters" (Gandalf, 31 Dec, 20:07): no light moves
       over this card, every sign has its own warmth (uHt, from warm()). */
    float ht=texture2D(uHt,(vec2(max(0.,cc.x+1.-o4),c.y)+.5)/64.).r;ht=ht*ht*(3.-2.*ht);
    hot=max(hot,ht*.62*(.45+.55*smoothstep(.05,.5,r)));f=(f-.5)/(1.+.2*ht)+.5;}
  vec2 cell=vec2(mod(id,8.),floor(id/8.));r=max(r,wd*.42);   /* a text gets the code's middle brightness, so all of it can be read */
  /* no code behind the name (uNm = its columns and rows) */
  float inNm=step(.5,uNm.z)*step(uNm.x-.5,c.x)*step(c.x,uNm.z+.5)*step(uNm.y-.5,c.y)*step(c.y,uNm.w+.5);
  float gl=(1.-inNm)*texture2D(uGly,(cell+vec2(.06)+f*.88)/8.).r*(1.-blank)*mix(dip,1.,wd)*sw;
  vec3 a=art((c+.5)/vec2(N,rows));float l=lum(a);vec3 tint=mix(uC,normalize(a+.05)*1.35,.1);
  /* a band of light slides over the code, with the tilt or by itself; each sign twinkles a little inside it */
  float d=(u.x+u.y*uR*.55)-(uM.x+uM.y*uR*.55),band=exp(-d*d*11.)+.45*exp(-(d-.62)*(d-.62)*16.)+.45*exp(-(d+.62)*(d+.62)*16.),tw=.75+.25*sin(uT*1.7+h2(c)*6.2832);
  /* on the other Elite cards the signs near the mouse light up in the card's own colour */
  float dn=md(u)/.22,near=own?0.:exp(-dn*dn)*uH,low=smoothstep(.5,.68,u.y);vec3 rb=mix(uC,vec3(1.),.18),tn=mix(tint,rb*1.25,near*.85),base=art(u)*mix(1.,.87,min(1.,uS));
  vec3 m=(tn*gl*(.1+1.05*pow(max(r,near*mix(.42,.62,low)),1.7))*(.6+.6*l)*2.3+mix(mix(vec3(1.),uC,.7),rb,near*.7)*gl*head*1.7)*uS*(.16+(uI<.5?1.5:mix(1.05,1.15,uH))*band*tw+.8*near);
  m*=(own?.48:.58)*mix(mix(1.,.45,low),1.,near);   /* softer behind the card text */
  m=max(m,mix(uC,vec3(1.),.5*lift)*gl*lift*1.05*min(1.,uS));
  m*=1.-.55*away*(1.-hot);m+=uC*fill*.12;m+=mix(uC,vec3(1.),.62)*gl*hot*1.05*min(1.,uS);base*=1.-.42*away;
  vec3 o=1.-(1.-base)*(1.-min(m,1.));
  /* This layer lies over the card's two dark fades (uF = their heights), so it draws them itself, and leaves them out on a lit sign. */
  float ft=uF.x>0.?.6*clamp(1.-u.y/uF.x,0.,1.):0.,bt=uF.y>0.?clamp((u.y-1.+uF.y)/uF.y,0.,1.):0.,fb=bt<.4?.45*bt/.4:.45+.37*(bt-.4)/.6;
  o*=mix((1.-ft)*(1.-fb),1.,max(hot,near*.85)*smoothstep(.15,.6,gl));
  o=max(o,mix(o,mix(uC,vec3(1.),.3),smoothstep(.12,.5,gl)*pk*.8));gl_FragColor=vec4(o,1.);}`
  };

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const layer = (card, artUrl) => (artUrl ? '<canvas class="fxc" data-fx="coderegen"' + (card.id === 'elites' ? ' data-codename' : '') + ' data-art="' + esc(artUrl) + '" data-pos="' + esc(card.artPos || '50% 30%') + '" aria-hidden="true"></canvas>' : '');

  /* ---- the one WebGL context (made at the first effect card, not before) ---- */
  const WORDS = ['JOHN GEPAKT', 'DAAAAGEN', 'DINGETJE TOCH?!', 'TE HARD GEGAAN', 'OH MY DAGEN', 'OH MY DAYS!', 'WAT DE FAKFAK', 'OKEEE LETS GO', 'WOLOLO', 'OULEH', 'VERKEERDE KANT', 'HELICOPTER', 'AIOIOIO', 'SKIFFA', 'MDMOS', 'PLOEZOE', 'STRAFFOE', 'BAFFOE', 'ZWAFFOE', 'AFFOE', 'JONKO', 'WIET', 'HET IS WIET', 'JANTJE', 'PIETER', 'JAMMERTJE GEPAKT', 'LAAT ME CHILLEN!', 'SHHH POPO KOMT!', 'KAN HET?!', 'JE WEET NIET', 'AFBLIJVEN!', 'JENSEN!', 'FRENSSEN!', 'BLENSEN!', 'TE HARD GAAN', 'BIJNA WELLOE', 'DIKKE TAKS', 'SLECHT GEZET', 'ZO IS NATUUR', 'HIER STAAT NIKS', 'WAT ZOEK JE?', 'IK ZIE JE WEL', 'NOG EEN PAKJE?', 'WEER EEN DUBBELE', 'WAAR IS MIJN 10?'];   // Gandalf, 30 Dec: hidden in the Coderegen code, never lit (max 16 signs each)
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
    const u = {}; ['uTex', 'uGly', 'uWrd', 'uHt', 'uM', 'uK', 'uO', 'uT', 'uS', 'uH', 'uR', 'uQ', 'uI', 'uX', 'uE', 'uP', 'uC', 'uF', 'uB3', 'uA', 'uW0', 'uW1', 'uW2', 'uNm'].forEach((n) => { u[n] = gl.getUniformLocation(p, n); });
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
  /* Where the three texts go, in code columns and rows. Free = not under the cost, the name or the description, and
     never touching each other. Same card, same spots. */
  function place(o, R) {
    const c = o.c, cr = c.getBoundingClientRect(), al = o.al && o.al[0] > 1 ? o.al : null, N = al ? al[0] : 36, sh = al ? al[1] : 0, rows = N * R * .8;
    let sd = o.q * 9301 + 49297; const rnd = () => { sd = (sd * 16807 + 11) % 2147483647; return sd / 2147483647; };
    const boxes = [], cell = (e, pad) => { if (!e || !cr.width) return; const b = e.getBoundingClientRect(); if (!b.width) return;
      boxes.push([Math.floor((b.left - cr.left) / cr.width * N + sh) - pad, Math.floor((b.top - cr.top) / cr.height * rows), Math.floor((b.right - cr.left) / cr.width * N + sh) + pad, Math.floor((b.bottom - cr.top) / cr.height * rows)]); };
    cell(o.mc.querySelector('.names'), 0); cell(o.mc.querySelector('.cost'), 0);
    const bot = Math.floor((o.fd && o.fd[2] > 0 ? o.fd[2] : .6) * rows) - 1, c0 = Math.ceil(sh), c1 = Math.floor(N + sh) - 1;
    const free = (x0, y0, x1, y1) => boxes.every((b) => x1 < b[0] || x0 > b[2] || y1 < b[1] || y0 > b[3]);
    const put = (n, hz, last) => { for (let i = 0; i < 400; i++) { const x = c0 + Math.floor(rnd() * (c1 - c0 + 1)), y = 1 + Math.floor(rnd() * last), x1 = hz ? x + n - 1 : x, y1 = hz ? y : y + n - 1;
      if (x < 0 || x1 > c1 || y1 > last || !free(x, y, x1, y1)) continue; boxes.push([x - 1, y - 1, x1 + 1, y1 + 1]); return [x, y]; } return null; };
    /* the longest text first, it has the fewest spots; if one way has no room, try the other */
    o.wp = pick(o.q).sort((a, b) => WORDS[b].length - WORDS[a].length).map((i) => { const n = WORDS[i].length, h = rnd() < .5; let g = h, at = put(n, g, bot); if (!at) { g = !h; at = put(n, g, bot); } return at ? [at[0], at[1], i, g ? n : -n] : [0, 0, -1, 0]; });
  }
  /* The columns and rows behind the name's letters. */
  function nameBox(o, R) {
    const n = o.mc.querySelector('.n1'), cr = o.c.getBoundingClientRect(); if (!n || !n.firstChild || !cr.width) return null;
    const g = document.createRange(); g.selectNodeContents(n); const b = g.getBoundingClientRect(), N = o.al && o.al[0] > 1 ? o.al[0] : 36, sh = o.al && o.al[0] > 1 ? o.al[1] : 0, rows = N * R * .8;
    return [Math.floor((b.left - cr.left) / cr.width * N + sh), Math.floor((b.top - cr.top) / cr.height * rows), Math.floor((b.right - cr.left) / cr.width * N + sh), Math.floor((b.bottom - cr.top) / cr.height * rows)];
  }
  /* 1337: how far each hidden text has decoded, 0 to 1. It grows for about a second while the mouse is near and sinks back after. */
  function wordsNear(o, R, dt) {
    const b = o.wb, al = o.al && o.al[0] > 1 ? o.al : [36, 0], N = al[0];
    (o.wp || []).forEach((w, i) => { const n = Math.abs(w[3]) - 1, mx = o.x * N + al[1] - w[0] - .5, my = o.y * N * R * .8 - w[1] - .5, h = w[3] > 0, k = Math.max(0, Math.min(n, h ? mx : my));
      const d = Math.hypot((mx - (h ? k : 0)) / N, (my - (h ? 0 : k)) / (N * .8)), on = w[2] >= 0 && o.h > .4 && d < (b[i] > .02 ? .2 : .15);
      b[i] = Math.max(0, Math.min(1, b[i] + (on ? dt / 1.3 : -dt / 1.1))); });
    return b.map((x) => x * x * (3 - 2 * x));
  }
  /* 1337: the warmth of every sign (64 x 64, one byte each). Signs near the mouse warm up, each at its own moment and pace, more up and
     down its column than sideways, and cool down slowly after: a loose glowing trail in the code, never a round spot. */
  const HS = 64, hn = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const HR = Float32Array.from({ length: HS * HS }, (_, i) => hn(i % HS, i / HS | 0)), HC = Float32Array.from({ length: HS }, (_, i) => hn(i, 77) - .5); let heatT = null;
  function warm(o, R, dt) {
    const h = o.ht || (o.ht = new Float32Array(HS * HS)), px = o.hp || (o.hp = new Uint8Array(HS * HS)), al = o.al && o.al[0] > 1 ? o.al : [36, 0], N = al[0], rows = Math.min(HS, Math.ceil(N * R * .8)), cols = Math.min(HS, Math.ceil(N) + 2);
    const mx = o.x * N + al[1], my = o.y * N * R * .8, on = o.h > .3; let top = 0;
    if (on || o.warm) for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const i = y * HS + x, q = HR[i], dx = (x + .5 - mx) / N, dy = ((y + .5 - my) / (N * .8) + HC[x] * .3) * .5;
      const near = on ? Math.exp(-(dx * dx + dy * dy) / .02) : 0, aim = Math.max(0, Math.min(1, near * 1.7 - q * .95 - .05));
      h[i] += aim > h[i] ? Math.min(aim - h[i], dt * (1.2 + 2.6 * q)) : Math.max(aim - h[i], -dt * (.45 + .7 * (1 - q))); px[i] = h[i] * 255; if (h[i] > top) top = h[i]; }
    o.warm = top;
    gl.activeTexture(gl.TEXTURE3); if (!heatT || !gl.isTexture(heatT)) { heatT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, heatT);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p[0], p[1])); }
    gl.bindTexture(gl.TEXTURE_2D, heatT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, HS, HS, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, px); gl.activeTexture(gl.TEXTURE0);
  }
  /* Seconds since 13:37 in Amsterdam while it is 13:37 there, else -1. Only for show, so the player's own clock will do. */
  const HOUR = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', hourCycle: 'h23' });
  function minute1337() { const ms = Date.now(), min = Math.floor(ms / 60000); return min % 60 === 37 && HOUR.format(ms) === '13' ? ms / 1000 - min * 60 : -1; }
  /* A card that stops moving: no mouse, nothing warm, no text half decoded. */
  const cold = (o) => { o.h = 0; o.wb = [0, 0, 0]; o.warm = 0; o.dt = 0; if (o.ht) { o.ht.fill(0); o.hp.fill(0); } };
  function draw(o, t) {
    const c = o.c, bw = c.clientWidth, bh = c.clientHeight; if (!bw || !o.t || dead) return;
    const w = Math.min(o.big ? BIG_W : MAX_W, Math.round(bw * Math.min(2, global.devicePixelRatio || 1))), h = Math.round(w * bh / bw), R = bh / bw;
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
    gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uGly, 1); gl.uniform1i(u.uWrd, 2); gl.uniform2f(u.uM, o.x, o.y); gl.uniform2f(u.uK, kx, ky);
    gl.uniform2f(u.uO, (1 - kx) * o.pos[0], (1 - ky) * o.pos[1]); gl.uniform1f(u.uT, t); gl.uniform1f(u.uS, STRENGTH);
    gl.uniform1f(u.uH, o.h); gl.uniform3f(u.uC, ...o.col); gl.uniform1f(u.uQ, o.q); gl.uniform1f(u.uI, quiet() ? 0 : 1);
    (o.wp || [[0, 0, -1, 0], [0, 0, -1, 0], [0, 0, -1, 0]]).forEach((w, i) => gl.uniform4f(u['uW' + i], ...w));
    gl.uniform4f(u.uA, ...(o.al || [0, 0, 0, 0])); gl.uniform4f(u.uNm, ...(o.nm || [0, 0, 0, 0])); gl.uniform3f(u.uF, ...(o.fd || [0, 0, 0]));
    gl.uniform1f(u.uX, o.own ? 1 : 0); gl.uniform1i(u.uHt, 3);
    if (o.own) {
      const p7 = quiet() ? -1 : minute1337(); gl.uniform1f(u.uP, Math.max(0, p7)); gl.uniform1f(u.uE, p7 < 0 ? 0 : Math.max(0, Math.min(1, p7 / 1.3, (60 - p7) / .9)));
      warm(o, R, o.dt); gl.uniform3f(u.uB3, ...wordsNear(o, R, o.dt)); o.dt = 0;
    }
    gl.uniform1f(u.uR, R); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    c.getContext('2d').drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h); o.drawn = true; o.w = bw;
    if (o.own && global.MosjesFoilEliteName) global.MosjesFoilEliteName.draw(o.mc, t);
  }
  function tick(ms) {
    raf = 0; if (ms - last < FRAME_MS - 4) { raf = requestAnimationFrame(tick); return; } const dt = Math.min(.1, (ms - last) / 1000); last = ms;
    let busy = false; const t = ms / 1000, still = quiet();
    items.forEach((o, c) => {
      if (!c.isConnected) { io.unobserve(c); items.delete(c); return; }
      if (!o.seen) return;
      if (!o.t) { if (!o.want && init()) { o.want = c.dataset.art; getArt(o.want).then((x) => { o.t = x; o.drawn = false; kick(); }); } return; }
      const hot = o.box && o.box.classList.contains('live'), move = !still && (hot || o.big || o.warm > 0 || o.wb.some((b) => b > 0) || o.mc.classList.contains('anim'));
      let tx, ty;
      if (hot) { tx = (+o.box.style.getPropertyValue('--dzx') + 1) / 2; ty = (+o.box.style.getPropertyValue('--dzy') + 1) / 2; }
      else if (move) { tx = .5 + .3 * Math.sin(t * .55 + o.ph); ty = .42 + .24 * Math.cos(t * .43 + o.ph * 1.3); } else { tx = .7; ty = .3; }
      const k = move ? .14 : 1; o.x += (tx - o.x) * k; o.y += (ty - o.y) * k; o.h += ((hot ? 1 : 0) - o.h) * k;
      if (move) { o.clk += dt; o.dt += dt; o.sk = !o.sk; if (hot || o.sk || !o.drawn) draw(o, o.clk); busy = true; }   /* a card without the mouse on it draws every other frame, half the work */
       else if (!o.drawn || o.moved || o.w !== c.clientWidth || hot) { cold(o); o.clk = STILL_T; draw(o, STILL_T); }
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
      items.set(c, { c, own: 'codename' in c.dataset, wb: [0, 0, 0], warm: 0, dt: 0, big: !!c.closest(BIG), q: [...c.dataset.art].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 997, 7), col: typeCol(c.closest('.mc')), mc: c.closest('.mc'), box: c.closest('.holo-3d'), pos: c.dataset.pos.split(' ').map((v) => parseFloat(v) / 100), x: 1.25, y: .45, h: 0, clk: STILL_T, ph: (seq++ % 7) * 1.7, seen: false }); io.observe(c); });
  }
  function start() { scan(document); new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) scan(n); }))).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('pointermove', () => { if (items.size) kick(); }, { passive: true }); addEventListener('resize', () => { if (items.size) kick(); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  global.MosjesFoilElite = { layer, WORDS };
})(window);
