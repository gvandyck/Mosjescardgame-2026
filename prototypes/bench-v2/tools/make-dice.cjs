/* Renders the tumbling dice sheets for css/fx-dice.css: one picture per number, 5 x 4 frames, the last frame lies still.
   Run: node prototypes/bench-v2/tools/make-dice.cjs <out folder>   (needs Playwright's Chromium) */
const { chromium } = require('playwright'), fs = require('fs'), out = process.argv[2];
const FS = `precision highp float; uniform vec2 off; uniform mat3 R; const float SZ=320.; const float RAD=.36;
float pip(vec3 p, vec2 c){ return length(vec3(p.xy-c, p.z-1.13))-.235; }
float face(vec3 p, int n){ float d=9.; float a=.5;
 if(n==1||n==3||n==5) d=min(d,length(vec3(p.xy,p.z-1.13))-(n==1?.29:.235));
 if(n>=2){ d=min(d,pip(p,vec2(-a,a))); d=min(d,pip(p,vec2(a,-a))); }
 if(n>=4){ d=min(d,pip(p,vec2(a,a))); d=min(d,pip(p,vec2(-a,-a))); }
 if(n==6){ d=min(d,pip(p,vec2(-a,0.))); d=min(d,pip(p,vec2(a,0.))); } return d; }
float pips(vec3 p){ float d=face(p,1); d=min(d,face(vec3(p.x,p.y,-p.z),6)); d=min(d,face(vec3(p.z,p.y,p.x),2)); d=min(d,face(vec3(p.z,p.y,-p.x),5));
 d=min(d,face(vec3(p.x,p.z,p.y),3)); d=min(d,face(vec3(p.x,p.z,-p.y),4)); return d; }
float body(vec3 p){ vec3 q=abs(p)-(1.-RAD); return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-RAD; }
float map(vec3 p){ return max(body(p),-pips(p)); }
vec3 nor(vec3 p){ vec2 e=vec2(.002,0.); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); }
vec4 shot(vec2 f){ vec2 u=(f/SZ*2.-1.)*1.78; vec3 ro=vec3(0.,0.,11.), rd=normalize(vec3(u,-11.)); float t=8.6; vec3 p; bool h=false;
 for(int i=0;i<90;i++){ p=ro+rd*t; float d=map(R*p); if(d<.001){h=true;break;} t+=d*.9; if(t>13.4)break; }
 if(!h) return vec4(0.); vec3 q=R*p; vec3 nl=nor(q); vec3 n=normalize(nl*R); /* transpose(R)*nl */
 bool dark=pips(q)<.006; vec3 L=normalize(vec3(-.42,.62,1.15)), V=-rd, H=normalize(L+V);
 float df=max(dot(n,L),0.), sky=.5+.5*n.y, sp=pow(max(dot(n,H),0.),dark?40.:70.), fr=pow(1.-max(dot(n,V),0.),3.);
 vec3 c= dark? vec3(.025,.024,.03)+.05*df+.35*sp : vec3(.97,.955,.925)*(.36+.18*sky+.52*df)+.28*sp+.05*fr;
 if(!dark){ vec3 b=vec3(.62,.70,.86); c=mix(c,c*b,(1.-df)*.45); }
 return vec4(min(c,1.),1.); }
void main(){ vec2 f=gl_FragCoord.xy-off; vec4 s=vec4(0.); for(int i=0;i<3;i++)for(int j=0;j<3;j++) s+=shot(f+(vec2(float(i),float(j))-1.)/3.); gl_FragColor=s/9.; }`;
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage();
for (let v = 1; v <= 6; v++) { const url = await p.evaluate(({ FS, v }) => {
  const c = document.createElement('canvas'); c.width = 1600; c.height = 1280; const g = c.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: true });
  const pr = g.createProgram(); [[g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [g.FRAGMENT_SHADER, FS]].forEach(([t, s]) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(pr, x); });
  g.linkProgram(pr); g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'a'); const al = g.getAttribLocation(pr, 'a'); g.enableVertexAttribArray(al); g.vertexAttribPointer(al, 2, g.FLOAT, false, 0, 0);
  /* column-major 3x3; world to die */
  const mul = (A, B) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(A[r] * B[c * 3] + A[3 + r] * B[c * 3 + 1] + A[6 + r] * B[c * 3 + 2]); return o; };
  const rx = (a) => [1, 0, 0, 0, Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a)], ry = (a) => [Math.cos(a), 0, -Math.sin(a), 0, 1, 0, Math.sin(a), 0, Math.cos(a)], rz = (a) => [Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 1];
  const D = Math.PI / 180, F = { 1: rx(0), 6: ry(Math.PI), 2: ry(Math.PI / 2), 5: ry(-Math.PI / 2), 3: rx(-Math.PI / 2), 4: rx(Math.PI / 2) }[v];
  for (let i = 0; i < 20; i++) { const q = i / 19, k = Math.pow(1 - q, 1.7);   // slows down as it comes to rest
    const M = mul(F, mul(rz((-4 + v * 1.5) * D), mul(ry((13 + (v % 2 ? 1 : -1) * 330 * k) * D), mul(rx((-15 - 560 * k) * D), rz(70 * k * D)))));
    const x = (i % 5) * 320, y = 1280 - 320 - Math.floor(i / 5) * 320; g.viewport(x, y, 320, 320); g.enable(g.SCISSOR_TEST); g.scissor(x, y, 320, 320);
    g.uniform2f(g.getUniformLocation(pr, 'off'), x, y); g.uniformMatrix3fv(g.getUniformLocation(pr, 'R'), false, M); g.drawArrays(g.TRIANGLES, 0, 3); }
  return c.toDataURL('image/webp', .86); }, { FS, v });
  fs.writeFileSync(out + '/die-' + v + '.webp', Buffer.from(url.split(',')[1], 'base64')); }
await b.close(); })();
