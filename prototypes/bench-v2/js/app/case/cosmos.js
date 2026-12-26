/* Cosmos 1.3.0 by Eluvade, https://github.com/Eluvade/cosmos
MIT License

Copyright (c) 2026 Eluvade

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
var Cosmos=(()=>{var At=Object.defineProperty;var mo=Object.getOwnPropertyDescriptor;var ho=Object.getOwnPropertyNames;var po=Object.prototype.hasOwnProperty;var go=(t,e)=>{for(var o in e)At(t,o,{get:e[o],enumerable:!0})},vo=(t,e,o,r)=>{if(e&&typeof e=="object"||typeof e=="function")for(let a of ho(e))!po.call(t,a)&&a!==o&&At(t,a,{get:()=>e[a],enumerable:!(r=mo(e,a))||r.enumerable});return t};var bo=t=>vo(At({},"__esModule",{value:!0}),t);var Yo={};go(Yo,{CelestialGenerator:()=>Rt,CelestialType:()=>c});var c;(function(t){t.TerrainWet="terrain_wet",t.TerrainDry="terrain_dry",t.Aquatic="aquatic",t.Barren="barren",t.GasGiant="gas_giant",t.GasGiantRinged="gas_giant_ringed",t.Molten="molten",t.Ice="ice",t.Star="star",t.BlackHole="black_hole",t.Galaxy="galaxy",t.Nebula="nebula"})(c||(c={}));var x={[c.TerrainWet]:{base1:[.4,.69,.78,1],base2:[.4,.69,.78,1],base3:[.204,.255,.616,1],land1:[.784,.831,.365,1],land2:[.388,.671,.247,1],land3:[.184,.341,.325,1],land4:[.157,.208,.251,1],cloud1:[.882,.949,1,1],cloud2:[.753,.89,1,1],cloud3:[.369,.439,.647,1],cloud4:[.251,.286,.451,1],atmo1:[.678,.847,.902,.25],atmo2:[0,.498,1,.35],atmo3:[0,0,.502,.45]},[c.TerrainDry]:{col1:[.96,.85,.63,1],col2:[.85,.65,.4,1],col3:[.58,.38,.26,1],col4:[.35,.22,.2,1]},[c.Aquatic]:{base1:[.157,.38,.69,1],base2:[.118,.286,.58,1],base3:[.078,.176,.42,1],land1:[.388,.671,.247,1],land2:[.255,.502,.216,1],land3:[.184,.341,.325,1],land4:[.118,.22,.259,1],cloud1:[.882,.949,1,1],cloud2:[.753,.89,1,1],cloud3:[.369,.439,.647,1],cloud4:[.251,.286,.451,1],atmo1:[.4,.7,.9,.25],atmo2:[.1,.4,.8,.35],atmo3:[.05,.15,.5,.45]},[c.Barren]:{base1:[.608,.62,.722,1],base2:[.278,.38,.486,1],base3:[.208,.224,.333,1],crater1:[.278,.38,.486,1],crater2:[.208,.224,.333,1]},[c.GasGiant]:{gas_base1:[.941,.71,.255,1],gas_base2:[.812,.459,.169,1],gas_base3:[.671,.318,.188,1],gas_base4:[.49,.22,.2,1],gas_dark1:[.231,.125,.153,1],gas_dark2:[.231,.125,.153,1],gas_dark3:[.129,.094,.106,1],gas_dark4:[.129,.094,.106,1]},[c.GasGiantRinged]:{gas1:[.941,.71,.255,1],gas2:[.812,.459,.169,1],gas3:[.671,.318,.188,1],gas4:[.49,.22,.2,1],gas_dark1:[.231,.125,.153,1],gas_dark2:[.2,.11,.14,1],gas_dark3:[.129,.094,.106,1],gas_dark4:[.1,.07,.09,1],ring1:[.941,.78,.45,1],ring2:[.812,.56,.3,1],ring3:[.58,.35,.2,1],ring4:[.35,.2,.15,1]},[c.Molten]:{base1:[.561,.302,.341,1],base2:[.322,.2,.247,1],base3:[.239,.161,.212,1],crater1:[.322,.2,.247,1],crater2:[.239,.161,.212,1],river1:[1,.537,.2,1],river2:[.902,.271,.224,1],river3:[.678,.184,.271,1]},[c.Ice]:{base1:[.98,1,1,1],base2:[.78,.831,1,1],base3:[.573,.561,.722,1],lake1:[.31,.643,.722,1],lake2:[.298,.408,.522,1],lake3:[.227,.247,.369,1],cloud1:[.882,.949,1,1],cloud2:[.753,.89,1,1],cloud3:[.369,.439,.647,1],cloud4:[.251,.286,.451,1]},[c.Star]:{star1:[1,.95,.5,1],star2:[1,.7,.2,1],star3:[.9,.35,.1,1],star4:[.6,.15,.05,1],glow:[1,.6,.15,1]},[c.BlackHole]:{glow1:[1,.902,.784,1],glow2:[.98,.588,.353,1],glow3:[.973,.353,.137,1],glow4:[.667,.039,.031,1],purple:[.498,.004,.498,1],rim:[1,.816,.694,1],inset:[.867,.686,.765,1]},[c.Galaxy]:{core:[1,.972,.898,1],bulge:[1,.839,.573,1],arm1:[.784,.867,1,1],arm2:[.396,.545,.878,1],knot:[1,.541,.616,1],dust:[.18,.106,.129,1],halo:[.318,.294,.514,1]}},S={[c.TerrainWet]:["base1","base2","base3","land1","land2","land3","land4","cloud1","cloud2","cloud3","cloud4","atmo1","atmo2","atmo3"],[c.TerrainDry]:["col1","col2","col3","col4"],[c.Aquatic]:["base1","base2","base3","land1","land2","land3","land4","cloud1","cloud2","cloud3","cloud4","atmo1","atmo2","atmo3"],[c.Barren]:["base1","base2","base3","crater1","crater2"],[c.GasGiant]:["gas_base1","gas_base2","gas_base3","gas_base4","gas_dark1","gas_dark2","gas_dark3","gas_dark4"],[c.GasGiantRinged]:["gas1","gas2","gas3","gas4","gas_dark1","gas_dark2","gas_dark3","gas_dark4","ring1","ring2","ring3","ring4"],[c.Molten]:["base1","base2","base3","crater1","crater2","river1","river2","river3"],[c.Ice]:["base1","base2","base3","lake1","lake2","lake3","cloud1","cloud2","cloud3","cloud4"],[c.Star]:["star1","star2","star3","star4","glow"],[c.BlackHole]:["glow1","glow2","glow3","glow4","purple","rim","inset"],[c.Galaxy]:["core","bulge","arm1","arm2","knot","dust","halo"]},v={[c.TerrainWet]:20,[c.TerrainDry]:10,[c.Aquatic]:20,[c.Barren]:10,[c.GasGiant]:9,[c.GasGiantRinged]:75,[c.Molten]:10,[c.Ice]:20,[c.Star]:60,[c.BlackHole]:10,[c.Galaxy]:20,[c.Nebula]:0};function ue(t,e,o){let r=t.createShader(e);if(!r)throw new Error("Failed to create shader");if(t.shaderSource(r,o),t.compileShader(r),!t.getShaderParameter(r,t.COMPILE_STATUS)){let a=t.getShaderInfoLog(r);throw t.deleteShader(r),new Error(`Shader compile error: ${a}`)}return r}function dt(t,e,o){let r=ue(t,t.VERTEX_SHADER,e),a=ue(t,t.FRAGMENT_SHADER,o),s=t.createProgram();if(!s)throw new Error("Failed to create program");if(t.attachShader(s,r),t.attachShader(s,a),t.linkProgram(s),!t.getProgramParameter(s,t.LINK_STATUS)){let l=t.getProgramInfoLog(s);throw t.deleteProgram(s),new Error(`Program link error: ${l}`)}return t.deleteShader(r),t.deleteShader(a),s}function Gt(t,e){let o=t.createTexture();if(!o)throw new Error("Failed to create texture");return t.bindTexture(t.TEXTURE_2D,o),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,e),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.REPEAT),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.REPEAT),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),o}function X(t,e){t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,1),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,1);let o=t.createTexture();if(!o)throw new Error("Failed to create BH texture");return t.bindTexture(t.TEXTURE_2D,o),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,e),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,0),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,0),o}function de(t){let e=t.createTexture();if(!e)throw new Error("Failed to create fallback texture");return t.bindTexture(t.TEXTURE_2D,e),t.texImage2D(t.TEXTURE_2D,0,t.LUMINANCE,1,1,0,t.LUMINANCE,t.UNSIGNED_BYTE,new Uint8Array([128])),e}function _e(t=128){let e=document.createElement("canvas");e.width=t,e.height=t;let o=e.getContext("2d"),r=48271,a=()=>(r=r*16807%2147483647,(r-1)/2147483646);o.fillStyle="rgb(128,128,128)",o.fillRect(0,0,t,t);let s=t/2,l=t/2,n=t*8;for(let d=0;d<n;d++){let f=a()*Math.PI*2,m=a()*t*.5,_=s+Math.cos(f)*m,g=l+Math.sin(f)*m,L=a()*t*.08+1,C=Math.floor(80+a()*96),M=.1+a()*.3;o.fillStyle=`rgba(${C},${C},${C},${M})`,o.beginPath(),o.arc(_,g,L,0,Math.PI*2),o.fill()}let i=o.createRadialGradient(s,l,0,s,l,t*.5);return i.addColorStop(0,"rgba(128,128,128,0)"),i.addColorStop(.7,"rgba(128,128,128,0)"),i.addColorStop(1,"rgba(128,128,128,0.5)"),o.fillStyle=i,o.fillRect(0,0,t,t),e}function me(t){return new Promise((e,o)=>{let r=new Image;r.crossOrigin="anonymous",r.onload=()=>e(r),r.onerror=()=>o(new Error(`Failed to load noise texture: ${t}`)),r.src=t})}function Y(t,e){let o=Math.imul(t|0,2654435761)+Math.imul(e|0,2246822519)|0;return o=Math.imul(o>>>16^o,73244475),o=Math.imul(o>>>16^o,73244475),o=o>>>16^o,(o>>>0)%1e4/100+.1}function $(t,e){let o=(Y(t,e)-.1)/100;return Math.min(.999999,Math.max(0,o))}function Ot(t,e,o){let r=(Y(t,11)%1+Y(t,12)/100)%1;return e+(o-e)*r}var he=`
attribute vec2 a_position;
varying vec2 v_pos;
void main() {
    v_pos = a_position * 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
}
`,Bt=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 v_pos;

uniform float u_pixels;
uniform float u_time;
uniform float u_time_speed;
uniform float u_rotation;
uniform vec2 u_light_origin;
uniform float u_seed1, u_seed2, u_seed3, u_seed4, u_seed5, u_seed6;
uniform vec4 u_col0, u_col1, u_col2, u_col3, u_col4, u_col5;
uniform vec4 u_col6, u_col7, u_col8, u_col9, u_col10, u_col11;
uniform vec4 u_col12, u_col13, u_col14, u_col15;
uniform sampler2D u_noise_tex;
`;var It=`
vec2 rotate2d(vec2 coord, float angle) {
    coord -= 0.5;
    coord *= mat2(vec2(cos(angle), -sin(angle)), vec2(sin(angle), cos(angle)));
    return coord + 0.5;
}

vec2 spherify(vec2 uv) {
    vec2 centered = uv * 2.0 - 1.0;
    float z2 = 1.0 - dot(centered, centered);
    if (z2 < 0.0) return uv;
    float z = sqrt(z2);
    vec2 sphere = centered / (z + 1.0);
    return sphere * 0.5 + 0.5;
}

// --- Standard noise (wrap vec2(1) * floor(sz+0.5)) ---

float rand_s(vec2 coord, float s, float sz) {
    coord = mod(coord, vec2(floor(sz + 0.5)));
    return fract(sin(dot(coord, vec2(12.9898, 78.233))) * 15.5453 * s);
}

float noise_s(vec2 coord, float s, float sz) {
    vec2 i = floor(coord);
    vec2 f = fract(coord);
    float a = rand_s(i, s, sz);
    float b = rand_s(i + vec2(1.0, 0.0), s, sz);
    float c = rand_s(i + vec2(0.0, 1.0), s, sz);
    float d = rand_s(i + vec2(1.0, 1.0), s, sz);
    vec2 cubic = f * f * (3.0 - 2.0 * f);
    return mix(a, b, cubic.x) + (c - a) * cubic.y * (1.0 - cubic.x) + (d - b) * cubic.x * cubic.y;
}

float fbm_s(vec2 coord, int oct, float s, float sz) {
    float value = 0.0;
    float scale = 0.5;
    for (int i = 0; i < 10; i++) {
        if (i >= oct) break;
        value += noise_s(coord, s, sz) * scale;
        coord *= 2.0;
        scale *= 0.5;
    }
    return value;
}

float circleNoise_s(vec2 uv, float s, float sz) {
    float uv_y = floor(uv.y);
    uv.x += uv_y * 0.31;
    vec2 f = fract(uv);
    float h = rand_s(vec2(floor(uv.x), floor(uv_y)), s, sz);
    float m = length(f - 0.25 - h * 0.5);
    float r = h * 0.25;
    return smoothstep(0.0, r, m * 0.75);
}

float circleCrater_s(vec2 uv, float s, float sz) {
    float uv_y = floor(uv.y);
    uv.x += uv_y * 0.31;
    vec2 f = fract(uv);
    float h = rand_s(vec2(floor(uv.x), floor(uv_y)), s, sz);
    float m = length(f - 0.25 - h * 0.5);
    float r = h * 0.25;
    return smoothstep(r - 0.10 * r, r, m);
}

// --- Wide noise (wrap vec2(2,1) * floor(sz+0.5)) ---

float rand_w(vec2 coord, float s, float sz) {
    coord = mod(coord, vec2(2.0, 1.0) * floor(sz + 0.5));
    return fract(sin(dot(coord, vec2(12.9898, 78.233))) * 15.5453 * s);
}

float noise_w(vec2 coord, float s, float sz) {
    vec2 i = floor(coord);
    vec2 f = fract(coord);
    float a = rand_w(i, s, sz);
    float b = rand_w(i + vec2(1.0, 0.0), s, sz);
    float c = rand_w(i + vec2(0.0, 1.0), s, sz);
    float d = rand_w(i + vec2(1.0, 1.0), s, sz);
    vec2 cubic = f * f * (3.0 - 2.0 * f);
    return mix(a, b, cubic.x) + (c - a) * cubic.y * (1.0 - cubic.x) + (d - b) * cubic.x * cubic.y;
}

float fbm_w(vec2 coord, int oct, float s, float sz) {
    float value = 0.0;
    float scale = 0.5;
    for (int i = 0; i < 10; i++) {
        if (i >= oct) break;
        value += noise_w(coord, s, sz) * scale;
        coord *= 2.0;
        scale *= 0.5;
    }
    return value;
}

float circleNoise_w(vec2 uv, float s, float sz) {
    float uv_y = floor(uv.y);
    uv.x += uv_y * 0.31;
    vec2 f = fract(uv);
    float h = rand_w(vec2(floor(uv.x), floor(uv_y)), s, sz);
    float m = length(f - 0.25 - h * 0.5);
    float r = h * 0.25;
    return smoothstep(0.0, r, m * 0.75);
}

// --- Voronoi cells (for star surface) ---

vec2 Hash2(vec2 p) {
    float r = 523.0 * sin(dot(p, vec2(53.3158, 43.6143)));
    return vec2(fract(15.32354 * r), fract(17.25865 * r));
}

float cells(vec2 p, float numCells, float tiles) {
    p *= numCells;
    float d = 1.0e10;
    for (int xo = -1; xo <= 1; xo++) {
        for (int yo = -1; yo <= 1; yo++) {
            vec2 tp = floor(p) + vec2(float(xo), float(yo));
            tp = p - tp - Hash2(mod(tp, numCells / tiles));
            d = min(d, dot(tp, tp));
        }
    }
    return sqrt(d);
}

// --- Circle pattern (for star blob/flare) ---

float circlePattern(vec2 uv, float circle_amt, float circle_sz, float s, float sz) {
    float invert = 1.0 / circle_amt;
    float offset = step(invert, mod(uv.y, invert * 2.0));
    uv.x += offset * invert * 0.5;
    vec2 rand_co = floor(uv * circle_amt) / circle_amt;
    uv = mod(uv, invert) * circle_amt;
    float r = rand_s(rand_co, s, sz);
    r = clamp(r, invert, 1.0 - invert);
    float circ = distance(uv, vec2(r));
    return smoothstep(circ, circ + 0.5, invert * circle_sz * rand_s(rand_co * 1.5, s, sz));
}

// --- Alpha compositing (source over) ---

vec4 alphaBlend(vec4 bg, vec4 fg) {
    float a = fg.a + bg.a * (1.0 - fg.a);
    if (a < 0.001) return vec4(0.0);
    vec3 rgb = (fg.rgb * fg.a + bg.rgb * bg.a * (1.0 - fg.a)) / a;
    return vec4(rgb, a);
}

// --- Branchless 4-color ramp (posterized) ---

vec4 sampleRamp4(float t, vec4 c0, vec4 c1, vec4 c2, vec4 c3) {
    t = clamp(t, 0.0, 1.0);
    vec4 r = mix(c0, c1, step(0.25, t));
    r = mix(r, c2, step(0.5, t));
    r = mix(r, c3, step(0.75, t));
    return r;
}

// --- Smooth 4-color gradient ---

vec4 smoothRamp4(float t, vec4 c0, vec4 c1, vec4 c2, vec4 c3) {
    t = clamp(t, 0.0, 1.0);
    vec4 r = mix(c0, c1, clamp(t / 0.333, 0.0, 1.0));
    r = mix(r, c2, clamp((t - 0.333) / 0.333, 0.0, 1.0));
    r = mix(r, c3, clamp((t - 0.666) / 0.334, 0.0, 1.0));
    return r;
}
`;function pe(t,e){let o=e!==1?`    uv = (uv - 0.5) * ${e.toFixed(4)} + 0.5;
`:"",r=t.map(a=>a.feature.glsl(a.params)).join(`
`);return Bt+It+`
void main() {
    vec2 raw_uv = v_pos;
    vec2 uv = (floor(raw_uv * u_pixels) / u_pixels) + 0.5;
${o}
    float d_circle = distance(uv, vec2(0.5));
    float d_light = distance(uv, u_light_origin);
    float a_circle = step(d_circle, 0.49999);
    float t = u_time * u_time_speed;

    vec2 rotated = rotate2d(uv, u_rotation);
    vec2 sphered = spherify(rotated);

    vec4 result = vec4(0.0);

${r}

    gl_FragColor = result;
}
`}function ge(t){return Bt+It+t}var _t=class{constructor(e,o,r){this.programs=new Map,this.noiseTexture=null,this.paletteCache=new Map,this.gl=e,this.quadVBO=o,this.fallbackTexture=r}setNoiseTexture(e){this.noiseTexture=e}precompile(e){this.programs.has(e.type)||this.buildProgram(e)}render(e,o,r){let a=this.gl,s=this.getOrBuild(e),l=o.resolution||512,n=o.seed,i=o.rotationAngle??0,d=o.timeSpeed??.1,f=o.lightPos??[.39,.7];a.useProgram(s.prog);let m=a.getAttribLocation(s.prog,"a_position");a.enableVertexAttribArray(m),a.bindBuffer(a.ARRAY_BUFFER,this.quadVBO),a.vertexAttribPointer(m,2,a.FLOAT,!1,0,0),this.setUniform1f(s,"u_pixels",l),this.setUniform1f(s,"u_time",r),this.setUniform1f(s,"u_time_speed",d),this.setUniform1f(s,"u_rotation",i),this.setUniform2f(s,"u_light_origin",f[0],f[1]);for(let E=1;E<=6;E++)this.setUniform1f(s,`u_seed${E}`,Y(n,E));let _={...e.defaults,...o.config},g=_.inclinationDeg??Ot(n,_.inclinationMin??0,_.inclinationMax??0);this.setUniform1f(s,"u_incl",Math.cos(g*Math.PI/180));let L=e.colorSlots,C=this.resolvePalette(e,n,_.colorVariation??0),M=o.colors||{};for(let E=0;E<16;E++){let P=L[E],G=[0,0,0,0];P&&(M[P]?G=M[P]:C[P]&&(G=C[P])),this.setUniform4f(s,`u_col${E}`,G[0],G[1],G[2],G[3])}a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,this.noiseTexture||this.fallbackTexture);let O=this.getUniform(s,"u_noise_tex");O!==null&&a.uniform1i(O,0),a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT),a.disable(a.BLEND),a.drawArrays(a.TRIANGLE_STRIP,0,4)}dispose(){let e=this.gl;this.programs.forEach(o=>e.deleteProgram(o.prog)),this.programs.clear(),this.paletteCache.clear()}resolvePalette(e,o,r){if(!e.seededPalette||!(r>0))return e.palette;let a=`${e.type}|${o}|${r}`,s=this.paletteCache.get(a);return s||(s=e.seededPalette(o,r,e.palette),this.paletteCache.size>=128&&this.paletteCache.clear(),this.paletteCache.set(a,s)),s}getOrBuild(e){let o=this.programs.get(e.type);return o||(o=this.buildProgram(e)),o}buildProgram(e){let o;if(e.mode==="composed"&&e.features)o=pe(e.features,e.uvScaling);else if(e.mode==="standalone"&&e.standaloneGlsl)o=ge(e.standaloneGlsl);else throw new Error(`Invalid profile mode for shader rendering: ${e.mode}`);let a={prog:dt(this.gl,he,o),uniforms:new Map};return this.programs.set(e.type,a),a}getUniform(e,o){return e.uniforms.has(o)||e.uniforms.set(o,this.gl.getUniformLocation(e.prog,o)),e.uniforms.get(o)}setUniform1f(e,o,r){let a=this.getUniform(e,o);a!==null&&this.gl.uniform1f(a,r)}setUniform2f(e,o,r,a){let s=this.getUniform(e,o);s!==null&&this.gl.uniform2f(s,r,a)}setUniform4f(e,o,r,a,s,l){let n=this.getUniform(e,o);n!==null&&this.gl.uniform4f(n,r,a,s,l)}};var H=.4,xo=84*Math.PI/180,ma=200/2*H,Ht=400/2*H,kt=350/2*H,zt=400/2*H,$t=1500/2*H*1.05,So=800/2*H,wo=1200/2*H,ve=33*H,To=83*H,Ro=20*H,yo=1200*H,Eo=-50*H,be=10,xe=3.33,Se=800,we=1.74;function Ut(){return new Float32Array(16)}function ht(){let t=Ut();return t[0]=t[5]=t[10]=t[15]=1,t}function K(t,e){let o=Ut();for(let r=0;r<4;r++)for(let a=0;a<4;a++)o[r*4+a]=t[a]*e[r*4]+t[4+a]*e[r*4+1]+t[8+a]*e[r*4+2]+t[12+a]*e[r*4+3];return o}function ye(t,e){let o=ht();return o[0]=t,o[5]=e,o}function Mo(t){let e=ht(),o=Math.cos(t),r=Math.sin(t);return e[5]=o,e[9]=-r,e[6]=r,e[10]=o,e}function Ee(t){let e=ht(),o=Math.cos(t),r=Math.sin(t);return e[0]=o,e[4]=-r,e[1]=r,e[5]=o,e}function Po(t,e,o){let r=ht();return r[12]=t,r[13]=e,r[14]=o,r}function Lo(){let t=Ut(),e=Se/2,o=Se/2;return t[0]=we/e,t[5]=-we/o,t[10]=-.001,t[11]=-1/yo,t[15]=1,t}function Nt(t,e,o=0){let r=ye(t,e);return o?K(Ee(o),r):r}function q(t,e=0){let o=ye(t,t);return e&&(o=K(Ee(e),o)),o=K(Po(0,Eo,0),o),K(Mo(xo),o)}var Co=`
attribute vec2 aPos;
uniform mat4 uMVP;
uniform mat4 uModel;
varying vec2 vUV;
varying float vZ;
void main() {
  vUV = aPos * 0.5 + 0.5;
  vZ  = (uModel * vec4(aPos, 0.0, 1.0)).z;
  gl_Position = uMVP * vec4(aPos, 0.0, 1.0);
}
`,Ao=`
precision mediump float;
varying vec2 vUV;
varying float vZ;
uniform sampler2D uTex;
uniform float uAlpha;
uniform float uClipZ;
void main() {
  vec4 c = texture2D(uTex, vUV);
  c *= uAlpha;
  if (uClipZ != 0.0) {
    float fade = smoothstep(-50.0, 50.0, vZ * uClipZ);
    c *= fade;
  }
  gl_FragColor = c;
}
`;function w(t,e){return`rgba(${Math.round(t[0]*255)},${Math.round(t[1]*255)},${Math.round(t[2]*255)},${e})`}function Go(t){return`rgb(${Math.round(t[0]*255)},${Math.round(t[1]*255)},${Math.round(t[2]*255)})`}function Te(t){return`rgba(${Math.round(t[0]*255)},${Math.round(t[1]*255)},${Math.round(t[2]*255)},`}function Oo(t){let e=t.glow1,o=t.glow2,r=t.glow3,a=t.glow4,s=t.purple,l=t.rim,n=t.inset;return{glow:[{offset:0,color:w(e,.65)},{offset:.08,color:w(e,.55)},{offset:.2,color:w(o,.6)},{offset:.34,color:w(o,.6)},{offset:.49,color:w(r,.55)},{offset:.63,color:w(r,.55)},{offset:.73,color:w(a,.45)},{offset:.83,color:w(a,.18)},{offset:.97,color:w(a,.05)},{offset:1,color:w(a,0)}],hGlow:[{offset:0,color:w(e,0)},{offset:.53,color:w(e,0)},{offset:.54,color:"rgba(255,255,255,0.7)"},{offset:.55,color:w(e,.85)},{offset:.59,color:w(o,.75)},{offset:.63,color:w(o,.85)},{offset:.73,color:w(r,.6)},{offset:.83,color:w(a,.4)},{offset:.97,color:w(a,.1)},{offset:1,color:w(a,0)}],backglow:[{offset:0,color:w(s,0)},{offset:.14,color:w(s,0)},{offset:.4,color:w(s,.1)},{offset:.7,color:"rgba(0,0,0,0)"},{offset:1,color:"rgba(0,0,0,0)"}],holeBloom:w(s,.6),holeHalo:w(s,.6),holeOuterRim:Go(l),holeInsetA:Te(l),holeInsetB:Te(n)}}function pt(t,e){let o=document.createElement("canvas");return o.width=Math.ceil(t),o.height=Math.ceil(e),[o,o.getContext("2d")]}function Bo(t){let e=ve*3,o=(Ht+e)*2,r=(kt+e)*2,[a,s]=pt(o,r),l=o/2,n=r/2;s.filter=`blur(${ve}px)`;let i=Math.sqrt(Ht**2+kt**2),d=s.createRadialGradient(l,n,0,l,n,i);for(let f of t.glow)d.addColorStop(f.offset,f.color);return s.fillStyle=d,s.beginPath(),s.ellipse(l,n,Ht,kt,0,0,Math.PI*2),s.fill(),a}function Me(t,e,o){let r=e*3,a=(t+r)*2,[s,l]=pt(a,a),n=a/2;l.filter=`blur(${e}px)`;let i=t*Math.SQRT2,d=l.createRadialGradient(n,n,0,n,n,i);for(let f of o)d.addColorStop(f.offset,f.color);return l.fillStyle=d,l.beginPath(),l.arc(n,n,t,0,Math.PI*2),l.fill(),s}function Io(t){return Me(So,To,t.hGlow)}function Ho(t){return Me(wo,Ro,t.backglow)}function ko(t){let[s,l]=pt(600,600),n=600/2,i=600/2;l.save(),l.filter="blur(100px)",l.fillStyle=t.holeBloom,l.beginPath(),l.arc(n,i,110,0,Math.PI*2),l.fill(),l.restore(),l.save(),l.filter="blur(50px)",l.fillStyle="white",l.beginPath(),l.arc(n,i,105,0,Math.PI*2),l.fill(),l.restore(),l.save(),l.filter="blur(2px)",l.fillStyle="rgb(0,0,0)",l.beginPath(),l.arc(n,i,108,0,Math.PI*2),l.fill(),l.restore(),l.save(),l.filter="blur(6px)",l.fillStyle=t.holeHalo,l.beginPath(),l.arc(n,i,102,0,Math.PI*2),l.fill(),l.restore(),l.save(),l.filter="blur(2px)",l.fillStyle=t.holeOuterRim,l.beginPath(),l.arc(n,i,100,0,Math.PI*2),l.fill(),l.restore(),l.fillStyle="black",l.beginPath(),l.arc(n,i,100,0,Math.PI*2),l.fill();let d=l.createRadialGradient(n,i,98,n,i,100);d.addColorStop(0,"transparent"),d.addColorStop(.5,t.holeInsetA+"0.15)"),d.addColorStop(1,t.holeInsetA+"0.5)"),l.fillStyle=d,l.beginPath(),l.arc(n,i,100,0,Math.PI*2),l.fill();let f=l.createRadialGradient(n,i,97,n,i,100);return f.addColorStop(0,"transparent"),f.addColorStop(.5,t.holeInsetB+"0.1)"),f.addColorStop(1,t.holeInsetB+"0.35)"),l.fillStyle=f,l.beginPath(),l.arc(n,i,100,0,Math.PI*2),l.fill(),s}function Re(t,e,o){let r=Math.ceil(e*2),[a,s]=pt(r,r),l=r/2;s.save(),s.beginPath(),s.arc(l,l,e,0,Math.PI*2),s.clip(),s.drawImage(t,0,0,r,r),s.restore(),s.globalCompositeOperation="destination-in";let n=s.createRadialGradient(l,l,0,l,l,e);for(let i of o)n.addColorStop(i.offset,`rgba(0,0,0,${i.alpha})`);return s.fillStyle=n,s.fillRect(0,0,r,r),s.globalCompositeOperation="source-over",a}var mt=class{constructor(e,o){this.state=null,this.noiseImage=null,this.gl=e,this.quadVBO=o}setNoiseImage(e){this.noiseImage=e,this.state&&!this.state.texHEH&&this.dispose()}init(e){let o=this.gl;this.dispose();let r=Oo(e),a=dt(o,Co,Ao);o.useProgram(a);let s=o.getUniformLocation(a,"uMVP"),l=o.getUniformLocation(a,"uModel"),n=o.getUniformLocation(a,"uTex"),i=o.getUniformLocation(a,"uAlpha"),d=o.getUniformLocation(a,"uClipZ"),f=o.getAttribLocation(a,"aPos");o.uniform1i(n,0);let m=Lo(),_=Bo(r),g=Io(r),L=Ho(r),C=ko(r),M=X(o,_),O=X(o,g),E=X(o,L),P=X(o,C),G=null,V=null;this.noiseImage&&(G=X(o,Re(this.noiseImage,zt,[{offset:0,alpha:1},{offset:.283,alpha:1},{offset:.99,alpha:0},{offset:1,alpha:0}])),V=X(o,Re(this.noiseImage,$t,[{offset:0,alpha:1},{offset:.283,alpha:.7},{offset:.99,alpha:0},{offset:1,alpha:0}]))),this.state={prog:a,locMvp:s,locModel:l,locTex:n,locAlpha:i,locClipZ:d,aPosLoc:f,proj:m,texGlow:M,glowHW:_.width/2,glowHH:_.height/2,texHGlow:O,hglowHS:g.width/2,texBglow:E,bglowHS:L.width/2,texHole:P,holeHS:C.width/2*H,texEH:G,texHEH:V}}render(e,o,r){let a=this.gl;(!this.state||this.state.texHEH===null&&this.noiseImage!==null)&&this.init(e);let s=this.state;a.useProgram(s.prog),a.bindBuffer(a.ARRAY_BUFFER,this.quadVBO),a.enableVertexAttribArray(s.aPosLoc),a.vertexAttribPointer(s.aPosLoc,2,a.FLOAT,!1,0,0),a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT),a.enable(a.BLEND),a.disable(a.DEPTH_TEST);let l=o*r,n=l%be/be*Math.PI*2,i=l%xe/xe*Math.PI*2,d=()=>a.blendFunc(a.ONE,a.ONE_MINUS_SRC_ALPHA),f=()=>a.blendFunc(a.ONE,a.ONE_MINUS_SRC_COLOR);d(),this.drawQuad(s,s.texGlow,Nt(s.glowHW,s.glowHH),1,0),s.texHEH&&(f(),this.drawQuad(s,s.texHEH,q($t,n),.35,-1)),d(),this.drawQuad(s,s.texHGlow,q(s.hglowHS),1,-1),this.drawQuad(s,s.texHGlow,q(s.hglowHS),1,-1),s.texEH&&(f(),this.drawQuad(s,s.texEH,Nt(zt,zt,i),.7,0)),d(),this.drawQuad(s,s.texBglow,q(s.bglowHS),1,0),this.drawQuad(s,s.texHole,Nt(s.holeHS,s.holeHS),1,0),d(),this.drawQuad(s,s.texHGlow,q(s.hglowHS),1,1),this.drawQuad(s,s.texHGlow,q(s.hglowHS),1,1),s.texHEH&&(f(),this.drawQuad(s,s.texHEH,q($t,n),.35,1)),a.disable(a.BLEND)}dispose(){if(!this.state)return;let e=this.gl,o=this.state;e.deleteProgram(o.prog),e.deleteTexture(o.texGlow),e.deleteTexture(o.texHGlow),e.deleteTexture(o.texBglow),e.deleteTexture(o.texHole),o.texEH&&e.deleteTexture(o.texEH),o.texHEH&&e.deleteTexture(o.texHEH),this.state=null}drawQuad(e,o,r,a,s){let l=this.gl,n=K(e.proj,r);l.uniformMatrix4fv(e.locMvp,!1,n),l.uniformMatrix4fv(e.locModel,!1,r),l.uniform1f(e.locAlpha,a),l.uniform1f(e.locClipZ,s),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,o),l.drawArrays(l.TRIANGLE_STRIP,0,4)}};var gt=class{constructor(e){this.hasSpare=!1,this.spare=0,this.s=e}next(){return this.s=(this.s*16807+0)%2147483647,(this.s-1)/2147483646}random(e,o){return o!==void 0?e+this.next()*(o-e):e!==void 0?this.next()*e:this.next()}randomGaussian(e=0,o=1){if(this.hasSpare)return this.hasSpare=!1,e+o*this.spare;let r,a,s;do r=this.next()*2-1,a=this.next()*2-1,s=r*r+a*a;while(s>=1||s===0);return s=Math.sqrt(-2*Math.log(s)/s),this.spare=a*s,this.hasSpare=!0,e+o*r*s}},zo=900,$o=7,No=1,Ft=1.85;function Pe(t){if(typeof document>"u")return new OffscreenCanvas(t,t);let e=document.createElement("canvas");return e.width=t,e.height=t,e}function Dt(t,e=512,o){let r=new gt(t),a=zo,s=new Float32Array(a*a*4),l=[1,0,0,1,0,0],n=[],i=()=>{n.push(l.slice())},d=()=>{let u=n.pop();u&&(l=u)},f=(u,h)=>{l[4]+=l[0]*u+l[2]*h,l[5]+=l[1]*u+l[3]*h},m=(u,h)=>{l[0]*=u,l[1]*=u,l[2]*=h,l[3]*=h},_=u=>{let h=Math.cos(u),y=Math.sin(u),p=l[0],b=l[1],T=l[2],R=l[3];l[0]=p*h+T*y,l[1]=b*h+R*y,l[2]=-p*y+T*h,l[3]=-b*y+R*h},g=0,L=0,C=0,M=0;function O(u,h,y,p){g=u<0?0:u>255?255:u|0,L=h<0?0:h>255?255:h|0,C=y<0?0:y>255?255:y|0,M=(p<0?0:p>255?255:p)/255}function E(u,h,y){let p=Math.abs(y)/2;if(p<.1||M<=0)return;let b=l[0],T=l[1],R=l[2],A=l[3],B=l[4],W=l[5],I=b*A-T*R;if(I===0)return;let U=b*u+R*h+B,F=T*u+A*h+W,k=p*Math.sqrt(b*b+R*R),lt=p*Math.sqrt(T*T+A*A);if(U-k<0||U+k>a||F-lt<0||F+lt>a)return;let re=Math.max(0,Math.floor(F-lt)),se=Math.min(a-1,Math.ceil(F+lt));if(se<re)return;let ct=A/I,ro=-R/I,so=(-A*B+R*W)/I,nt=-T/I,lo=b/I,co=(T*B-b*W)/I,Mt=ct*ct+nt*nt,no=p*p,it=1-M,io=g*M,fo=L*M,uo=C*M;for(let ft=re;ft<=se;ft++){let le=ft+.5,Pt=ct*.5+ro*le+so-u,Lt=nt*.5+lo*le+co-h,ut=2*(ct*Pt+nt*Lt),_o=Pt*Pt+Lt*Lt-no,ce=ut*ut-4*Mt*_o;if(ce<0)continue;let ne=Math.sqrt(ce),Ct=Math.max(0,Math.ceil((-ut-ne)/(2*Mt))),ie=Math.min(a-1,Math.floor((-ut+ne)/(2*Mt)));if(ie<Ct)continue;let D=(ft*a+Ct)*4;for(let fe=Ct;fe<=ie;fe++)s[D]=io+s[D]*it,s[D+1]=fo+s[D+1]*it,s[D+2]=uo+s[D+2]*it,s[D+3]=M+s[D+3]*it,D+=4}}function P(u,h,y,p,b){b=b+a/2e3;let T=8300+Math.floor(a/3),R=a/1500,A=20;for(let B=0;B<T;B++)O(u+r.random(A),y+r.random(A),h+r.random(A),Math.abs(r.randomGaussian())/4),E(-a/2+a/2*r.randomGaussian(),a*r.randomGaussian()/p,r.randomGaussian(a/100,a/p+a/40)),O(255,255,255,b*r.randomGaussian()/2),E(-a/2+a/2*r.randomGaussian(),a*r.randomGaussian()/p,R*r.randomGaussian())}function G(){let u=a*4;for(let h=0;h<u;h++)O(255,255,255,Math.abs(255*r.randomGaussian())),E(-a/2+a/2*r.randomGaussian(),a*r.randomGaussian()*r.randomGaussian()*r.randomGaussian()*r.randomGaussian(),.5*r.randomGaussian())}function V(){i(),f(r.random(-a/2,a/2),r.random(-a/10,a/10)),P(r.random(100,255),r.random(100,255),r.random(100,255),29,100),m(.05,.05),P(r.random(100,255),r.random(100,255),r.random(100,255),10,2),P(255,255,255,2,2),G(),d()}i(),f(a/2,a/2);let Kt=r.random(.3,1);m(Kt,Kt),_(r.random(-Math.PI,Math.PI));let yt=o?.dominant??[r.random(10,255),r.random(10,255),r.random(10,255)];P(yt[0],yt[1],yt[2],3,6),G();let z=o?.accents??[[200,200,200],[0,200,250],[250,100,250]];P(z[0][0],z[0][1],z[0][2],7,205),z.length>1&&P(z[1][0],z[1][1],z[1][2],22,205),z.length>2&&P(z[2][0],z[2][1],z[2][2],25,205);let Qe=Math.floor(r.random(0,3.1));for(let u=0;u<Qe;u++)V();let Ke=Math.max(10,a/12),Je=Math.floor(r.random(5,Ke));for(let u=0;u<Je;u++)i(),f(a/3*r.randomGaussian(),a/3*r.randomGaussian()),m(r.random(.5,1),r.random(.5,1)),_(r.random(-Math.PI/4,Math.PI/4)),P(r.random(100,255),r.random(100,255),r.random(100,255),15,100),d();d();let to=a/2,eo=a/2,oo=a*.36,ao=a*.6,Jt=new gt(t^1540483477|0||1),rt=5,te=new Float64Array(rt),ee=new Float64Array(rt);for(let u=0;u<rt;u++)te[u]=Jt.random(.05,.18)/(u+1),ee[u]=Jt.random(0,Math.PI*2);for(let u=0;u<a;u++){let h=u+.5-eo;for(let y=0;y<a;y++){let p=y+.5-to,b=Math.sqrt(p*p+h*h),T=Math.atan2(h,p),R=0;for(let k=0;k<rt;k++)R+=te[k]*Math.sin((k+1)*T+ee[k]);let A=a*.5/Math.max(Math.abs(Math.cos(T)),Math.abs(Math.sin(T))),B=ao*(1+R),W=A*.98;B>W&&(B=W);let I=oo*(1+R);I>B*.6&&(I=B*.6);let U;if(b<=I)continue;if(b>=B)U=0;else{let k=(b-I)/(B-I);U=1-k*k*(3-2*k)}let F=(u*a+y)*4;s[F]*=U,s[F+1]*=U,s[F+2]*=U,s[F+3]*=U}}let oe=new ImageData(a,a),st=oe.data;for(let u=0;u<s.length;u+=4){let h=s[u+3];if(h>0){let y=1/h,p=s[u]*y,b=s[u+1]*y,T=s[u+2]*y,R=.299*p+.587*b+.114*T;p=R+(p-R)*Ft,b=R+(b-R)*Ft,T=R+(T-R)*Ft,st[u]=p>255?255:p<0?0:p,st[u+1]=b>255?255:b<0?0:b,st[u+2]=T>255?255:T<0?0:T;let A=Math.pow(h,$o)*No;st[u+3]=(A>1?1:A)*255+.5|0}}let Et=Pe(a);if(Et.getContext("2d").putImageData(oe,0,0),e===a)return Et;let ae=Pe(e);return ae.getContext("2d").drawImage(Et,0,0,e,e),ae}var N={id:"base_planet",seedSlots:[1],colorSlotRange:[0,3],glsl:t=>{let e=t.uvSource===1?"sphered":"rotated",o=t.octaves||6,r=`u_seed${t.seedSlot||1}`,a=`u_col${t.colorStart||0}`,s=`u_col${(t.colorStart||0)+1}`,l=`u_col${(t.colorStart||0)+2}`;return`
    // === BASE PLANET ===
    {
        float base_sz = ${(t.noiseScale||10).toFixed(1)};
        float base_fbm1 = fbm_s(${e}, ${o}, ${r}, base_sz);
        float base_dl = d_light + fbm_s(${e} * base_sz + base_fbm1 + vec2(t, 0.0), ${o}, ${r}, base_sz) * 0.1;

        vec4 base_col = mix(${a}, ${s}, step(0.4, base_dl));
        base_col = mix(base_col, ${l}, step(0.6, base_dl));
        result = vec4(base_col.rgb, a_circle * base_col.a);
    }`}};var vt={id:"land_mass",seedSlots:[2],colorSlotRange:[3,7],glsl:t=>{let e=(t.landCutoff??.5).toFixed(4),o=`u_seed${t.seedSlot||2}`,r=`u_col${t.colorStart||3}`,a=`u_col${(t.colorStart||3)+1}`,s=`u_col${(t.colorStart||3)+2}`,l=`u_col${(t.colorStart||3)+3}`;return`
    // === LAND MASS ===
    {
        float land_sz = ${(t.noiseScale||10).toFixed(1)};
        vec2 land_base = sphered * land_sz + vec2(t, 0.0);
        float lf1 = fbm_s(land_base, 6, ${o}, land_sz);
        float lf2 = fbm_s(land_base - u_light_origin * lf1, 6, ${o}, land_sz);
        float lf3 = fbm_s(land_base - u_light_origin * 1.5 * lf1, 6, ${o}, land_sz);
        float lf4 = fbm_s(land_base - u_light_origin * 2.0 * lf1, 6, ${o}, land_sz);

        float dl_mid = step(0.4, d_light);
        float dl_hi  = step(0.6, d_light);
        float dl_lo  = 1.0 - dl_mid;
        lf4 *= mix(1.0, 0.9, dl_lo);
        lf2 *= mix(1.0, 1.05, dl_mid) * mix(1.0, 1.3, dl_hi);
        lf3 *= mix(1.0, 1.05, dl_mid) * mix(1.0, 1.4, dl_hi);
        lf4 *= mix(1.0, 1.05, dl_mid) * mix(1.0, 1.8, dl_hi);

        float ld = pow(d_light, 2.0) * 0.1;
        vec4 land_col = ${l};
        land_col = mix(land_col, ${s}, step(lf4 + ld, lf1));
        land_col = mix(land_col, ${a}, step(lf3 + ld, lf1));
        land_col = mix(land_col, ${r}, step(lf2 + ld, lf1));
        float land_a = step(${e}, lf1) * a_circle * land_col.a;
        result = alphaBlend(result, vec4(land_col.rgb, land_a));
    }`}};var j={id:"clouds",seedSlots:[3],colorSlotRange:[7,11],glsl:t=>{let e=(t.cloudCover??.546).toFixed(4),o=(t.cloudScale||4).toFixed(1),r=`u_seed${t.seedSlot||3}`,a=`u_col${t.colorStart||7}`,s=`u_col${(t.colorStart||7)+1}`,l=`u_col${(t.colorStart||7)+2}`,n=`u_col${(t.colorStart||7)+3}`;return`
    // === CLOUD LAYER ===
    {
        float cloud_sz = ${o};
        vec2 cloud_uv = sphered;
        cloud_uv.y += smoothstep(0.0, 1.3, abs(cloud_uv.x - 0.4));
        cloud_uv *= vec2(1.0, 2.5);

        float c_noise = 0.0;
        for (int j = 0; j < 9; j++) {
            c_noise += circleNoise_s(cloud_uv * cloud_sz * 0.3 + float(j + 1) + 10.0 + vec2(t, 0.0), ${r}, cloud_sz);
        }
        float cloud_c = fbm_s(cloud_uv * cloud_sz + c_noise + vec2(t, 0.0), 4, ${r}, cloud_sz);

        float cloud_cover = ${e};
        vec4 cloud_col = ${a};
        cloud_col = mix(cloud_col, ${s}, step(cloud_c, cloud_cover + 0.03));
        cloud_col = mix(cloud_col, ${l}, step(0.4, d_light + cloud_c * 0.2));
        cloud_col = mix(cloud_col, ${n}, step(0.6, d_light + cloud_c * 0.2));
        float cloud_d = distance(uv, vec2(0.5));
        cloud_c *= step(cloud_d, 0.5);
        float cloud_a = step(cloud_cover, cloud_c) * a_circle * cloud_col.a;
        result = alphaBlend(result, vec4(cloud_col.rgb, cloud_a));
    }`}};var bt={id:"atmosphere",seedSlots:[],colorSlotRange:[11,14],glsl:t=>{let e=`u_col${t.colorStart||11}`,o=`u_col${(t.colorStart||11)+1}`,r=`u_col${(t.colorStart||11)+2}`;return`
    // === ATMOSPHERE ===
    {
        vec2 atmo_ndc = 2.0 * uv - 1.0;
        float atmo_d = length(atmo_ndc);
        vec4 atmo = mix(vec4(0.0), ${e}, smoothstep(0.65, 0.87, atmo_d));
        atmo = mix(atmo, ${o}, smoothstep(0.87, 0.97, atmo_d));
        atmo = mix(atmo, ${r}, smoothstep(0.97, 1.04, atmo_d));
        atmo = mix(atmo, vec4(0.0), smoothstep(1.04, 1.05, atmo_d));
        result = alphaBlend(result, atmo);
    }`}};var Le={type:c.TerrainWet,mode:"composed",uvScaling:1.05,features:[{feature:N,params:{uvSource:0,octaves:6,seedSlot:1,colorStart:0,noiseScale:10}},{feature:vt,params:{landCutoff:.5,seedSlot:2,colorStart:3,noiseScale:10}},{feature:j,params:{cloudCover:.546,cloudScale:4,seedSlot:3,colorStart:7}},{feature:bt,params:{colorStart:11}}],palette:x[c.TerrainWet],colorSlots:S[c.TerrainWet],loopLCM:v[c.TerrainWet],defaults:{fbmOctaves:6,noiseScale:10,cloudCover:.546,cloudScale:4,landCutoff:.5}};var Ce=`
void main() {
    vec2 raw_uv = v_pos;
    vec2 uv = (floor(raw_uv * u_pixels) / u_pixels) + 0.5;

    float d_circle = distance(uv, vec2(0.5));
    float a = step(d_circle, 0.49999);
    float t = u_time * u_time_speed;

    vec2 suv = spherify(uv);
    float d_light = distance(suv, u_light_origin);
    suv = rotate2d(suv, u_rotation);

    float sz = 10.0;
    float f = fbm_s(suv * sz + vec2(t, 0.0), 4, u_seed1, sz);

    d_light = smoothstep(-0.3, 1.2, d_light);
    d_light *= mix(1.0, 0.9, step(d_light, 0.362));
    d_light *= mix(1.0, 0.9, step(d_light, 0.525));

    float c = d_light * pow(f, 0.8) * 3.5;
    float posterize = floor(c * 4.0) / 4.0;
    vec4 col = sampleRamp4(posterize, u_col0, u_col1, u_col2, u_col3);

    gl_FragColor = vec4(col.rgb, a * col.a);
}
`;var Ae={type:c.TerrainDry,mode:"standalone",uvScaling:1,standaloneGlsl:Ce,palette:x[c.TerrainDry],colorSlots:S[c.TerrainDry],loopLCM:v[c.TerrainDry],defaults:{}};var Ge={type:c.Aquatic,mode:"composed",uvScaling:1.05,features:[{feature:N,params:{uvSource:0,octaves:6,seedSlot:1,colorStart:0,noiseScale:10}},{feature:vt,params:{landCutoff:.65,seedSlot:2,colorStart:3,noiseScale:10}},{feature:j,params:{cloudCover:.546,cloudScale:4,seedSlot:3,colorStart:7}},{feature:bt,params:{colorStart:11}}],palette:x[c.Aquatic],colorSlots:S[c.Aquatic],loopLCM:v[c.Aquatic],defaults:{fbmOctaves:6,noiseScale:10,cloudCover:.546,cloudScale:4,landCutoff:.65}};var xt={id:"craters",seedSlots:[2],colorSlotRange:[3,5],glsl:t=>{let e=(t.craterScale||5).toFixed(1),o=`u_seed${t.seedSlot||2}`,r=`u_col${t.colorStart||3}`,a=`u_col${(t.colorStart||3)+1}`;return`
    // === CRATER LAYER ===
    {
        float crater_sz = ${e};
        float c1_val = 1.0;
        for (int i = 0; i < 2; i++) {
            c1_val *= circleCrater_s(sphered * crater_sz + float(i + 1) + 10.0 + vec2(t, 0.0), ${o}, crater_sz);
        }
        float crater1 = 1.0 - c1_val;

        float c2_val = 1.0;
        vec2 c2_off = (u_light_origin - 0.5) * 0.04;
        for (int i = 0; i < 2; i++) {
            c2_val *= circleCrater_s((sphered + c2_off) * crater_sz + float(i + 1) + 10.0 + vec2(t, 0.0), ${o}, crater_sz);
        }
        float crater2 = 1.0 - c2_val;

        vec4 crater_col = ${r};
        float crater_a = step(0.5, crater1) * a_circle;
        crater_col = mix(crater_col, ${a}, step(crater2, crater1 - (0.5 - d_light) * 2.0));
        crater_col = mix(crater_col, ${a}, step(0.4, d_light));
        crater_a *= step(d_circle, 0.5);
        result = alphaBlend(result, vec4(crater_col.rgb, crater_a * crater_col.a));
    }`}};var Oe={type:c.Barren,mode:"composed",uvScaling:1,features:[{feature:N,params:{uvSource:0,octaves:6,seedSlot:1,colorStart:0,noiseScale:10}},{feature:xt,params:{craterScale:5,seedSlot:2,colorStart:3}}],palette:x[c.Barren],colorSlots:S[c.Barren],loopLCM:v[c.Barren],defaults:{fbmOctaves:6,noiseScale:10,craterScale:5}};var Be=`
void main() {
    vec2 raw_uv = v_pos;
    vec2 uv = (floor(raw_uv * u_pixels) / u_pixels) + 0.5;

    float d_circle = distance(uv, vec2(0.5));
    float d_light = distance(uv, u_light_origin);
    float a_circle = step(d_circle, 0.49999);
    float t = u_time * u_time_speed;

    vec2 rotated = rotate2d(uv, u_rotation);
    vec2 sphered = spherify(rotated);

    // === BASE GAS ===
    float gas_sz = 9.0;
    vec2 gas_uv = sphered;
    float cn_base = 0.0;
    for (int j = 0; j < 9; j++) {
        cn_base += circleNoise_s(gas_uv * gas_sz * 0.3 + float(j + 1) + 10.0 + vec2(t, 0.0), u_seed1, gas_sz);
    }
    float gas_c = fbm_s(gas_uv * gas_sz + cn_base + vec2(t, 0.0), 5, u_seed1, gas_sz);

    vec4 gas_col = u_col0;
    gas_col = mix(gas_col, u_col1, step(gas_c, 0.03));
    gas_col = mix(gas_col, u_col2, step(0.4, d_light + gas_c * 0.2));
    gas_col = mix(gas_col, u_col3, step(0.6, d_light + gas_c * 0.2));
    vec4 result = vec4(gas_col.rgb, a_circle * gas_col.a);

    // === DARK GAS OVERLAY ===
    vec2 gas2_uv = sphered;
    gas2_uv.y += smoothstep(0.0, 1.3, abs(gas2_uv.x - 0.4));
    float cn_dark = 0.0;
    for (int j = 0; j < 9; j++) {
        cn_dark += circleNoise_s(gas2_uv * gas_sz * 0.3 + float(j + 1) + 10.0 + vec2(t, 0.0), u_seed2, gas_sz);
    }
    float gas2_c = fbm_s(gas2_uv * gas_sz + cn_dark + vec2(t, 0.0), 5, u_seed2, gas_sz);

    float cloud_cover = 0.538;
    vec4 gas2_col = u_col4;
    gas2_col = mix(gas2_col, u_col5, step(gas2_c, cloud_cover + 0.03));
    gas2_col = mix(gas2_col, u_col6, step(0.4, d_light + gas2_c * 0.2));
    gas2_col = mix(gas2_col, u_col7, step(0.6, d_light + gas2_c * 0.2));
    float gas2_a = step(cloud_cover, gas2_c) * a_circle * gas2_col.a;
    result = alphaBlend(result, vec4(gas2_col.rgb, gas2_a));

    gl_FragColor = result;
}
`;var Ie={type:c.GasGiant,mode:"standalone",uvScaling:1,standaloneGlsl:Be,palette:x[c.GasGiant],colorSlots:S[c.GasGiant],loopLCM:v[c.GasGiant],defaults:{}};var He=`
void main() {
    vec2 raw_uv = v_pos;
    vec2 uv = (floor(raw_uv * u_pixels) / u_pixels) + 0.5;
    float t = u_time * u_time_speed;

    // Planet body at 50% scale to leave room for ring
    float body_scale = 2.0;
    vec2 body_raw = v_pos * body_scale;
    vec2 body_uv = (floor(body_raw * u_pixels) / u_pixels) + 0.5;

    float body_d_circle = distance(body_uv, vec2(0.5));
    float body_a = step(body_d_circle, 0.49999);
    float body_d_light = distance(body_uv, u_light_origin);

    vec2 body_rotated = rotate2d(body_uv, u_rotation);
    vec2 body_sphered = spherify(body_rotated);

    // === DENSE GAS PLANET ===
    float gas_sz = 15.0;
    float band = fbm_w(vec2(0.0, body_sphered.y * gas_sz), 6, u_seed1, gas_sz);
    float turb = 0.0;
    for (int j = 0; j < 10; j++) {
        turb += circleNoise_w(body_sphered * gas_sz * 0.3 + float(j + 1) + 10.0 + vec2(t, 0.0), u_seed1, gas_sz);
    }

    float gf1 = fbm_w(body_sphered * gas_sz, 6, u_seed1, gas_sz);
    float gf2 = fbm_w(body_sphered * vec2(1.0, 2.0) * gas_sz + gf1 + vec2(-t, 0.0) + turb, 6, u_seed1, gas_sz);
    gf2 *= pow(band, 2.0) * 7.0;
    float light = gf2 + body_d_light * 1.8;
    gf2 += pow(body_d_light, 1.0) - 0.3;
    gf2 = smoothstep(-0.2, 4.0 - gf2, light);

    float posterized = floor(gf2 * 4.0) / 2.0;
    vec4 gas_col = mix(
        sampleRamp4(posterized, u_col0, u_col1, u_col2, u_col3),
        sampleRamp4(posterized - 1.0, u_col4, u_col5, u_col6, u_col7),
        step(0.625, gf2)
    );
    vec4 result = vec4(gas_col.rgb, body_a * gas_col.a);

    // === RING LAYER ===
    float ring_sz = 25.0;
    float ring_width = 0.143;
    float ring_perspective = 6.0;
    float scale_planet = 4.0;

    vec2 ring_uv = rotate2d(uv, u_rotation);
    vec2 ring_center = ring_uv - vec2(0.0, 0.5);
    ring_center *= vec2(1.0, ring_perspective);
    float center_d = distance(ring_center, vec2(0.5, 0.0));

    float ring = smoothstep(0.5 - ring_width * 2.0, 0.5 - ring_width, center_d);
    ring *= smoothstep(center_d - ring_width, center_d, 0.4);

    // Hide ring behind planet in upper half
    float behind = step(ring_uv.y, 0.5) * (1.0 - step(1.0 / scale_planet, distance(ring_uv, vec2(0.5))));
    ring *= 1.0 - behind;

    // Ring material noise
    vec2 ring_mat_uv = rotate2d(ring_center + vec2(0.0, 0.5), t);
    ring *= fbm_w(ring_mat_uv * ring_sz, 8, u_seed2, ring_sz);

    float ring_posterized = floor((ring + pow(body_d_light, 2.0) * 2.0) * 4.0) / 4.0;
    vec4 ring_col = mix(
        sampleRamp4(ring_posterized, u_col8, u_col9, u_col10, u_col11),
        sampleRamp4(ring_posterized - 1.0, u_col8, u_col9, u_col10, u_col11),
        step(1.0, ring_posterized)
    );
    float ring_a = step(0.28, ring);
    result = alphaBlend(result, vec4(ring_col.rgb, ring_a * ring_col.a));

    gl_FragColor = result;
}
`;var ke={type:c.GasGiantRinged,mode:"standalone",uvScaling:1,standaloneGlsl:He,palette:x[c.GasGiantRinged],colorSlots:S[c.GasGiantRinged],loopLCM:v[c.GasGiantRinged],defaults:{}};var St={id:"flow_layer",seedSlots:[2,3],colorSlotRange:[3,6],glsl:t=>{let e=t.flowOctaves||5,o=(t.flowCutoff??.6).toFixed(4),r=(t.flowScale||10).toFixed(1),a=`u_seed${t.seedSlot||3}`,s=`u_col${t.colorStart||5}`,l=`u_col${(t.colorStart||5)+1}`,n=`u_col${(t.colorStart||5)+2}`,i=(t.useScroll===1,"vec2(t, 0.0)");return`
    // === FLOW LAYER ===
    {
        float flow_sz = ${r};
        float flow_cutoff = ${o};
        float rf1 = fbm_w(sphered * flow_sz + vec2(t, 0.0), ${e}, ${a}, flow_sz);
        float river = fbm_w(sphered + vec2(t, 0.0) + rf1 * 2.5, ${e}, ${a}, flow_sz);
        river = step(flow_cutoff, river);

        vec4 flow_col = ${s};
        flow_col = mix(flow_col, ${l}, step(0.4, d_light));
        flow_col = mix(flow_col, ${n}, step(0.6, d_light));
        float flow_a = river * a_circle * flow_col.a;
        result = alphaBlend(result, vec4(flow_col.rgb, flow_a));
    }`}};var ze={type:c.Molten,mode:"composed",uvScaling:1,features:[{feature:N,params:{uvSource:1,octaves:6,seedSlot:1,colorStart:0,noiseScale:10}},{feature:xt,params:{craterScale:5,seedSlot:2,colorStart:3}},{feature:St,params:{flowOctaves:5,flowCutoff:.6,flowScale:10,seedSlot:3,colorStart:5}}],palette:x[c.Molten],colorSlots:S[c.Molten],loopLCM:v[c.Molten],defaults:{fbmOctaves:6,noiseScale:10,craterScale:5,flowCutoff:.6,flowOctaves:5,flowScale:10}};var $e={type:c.Ice,mode:"composed",uvScaling:1,features:[{feature:N,params:{uvSource:0,octaves:6,seedSlot:1,colorStart:0,noiseScale:10}},{feature:St,params:{flowOctaves:4,flowCutoff:.6,flowScale:10,seedSlot:2,colorStart:3}},{feature:j,params:{cloudCover:.546,cloudScale:4,seedSlot:3,colorStart:6}}],palette:x[c.Ice],colorSlots:S[c.Ice],loopLCM:v[c.Ice],defaults:{fbmOctaves:6,noiseScale:10,cloudCover:.546,cloudScale:4,flowCutoff:.6,flowOctaves:4,flowScale:10}};var Ne=`
void main() {
    vec2 raw_uv = v_pos;
    vec2 uv = (floor(raw_uv * u_pixels) / u_pixels) + 0.5;
    float t = u_time * u_time_speed;

    vec2 centered = uv - 0.5;
    float d_circle = length(centered);
    float angle = atan(centered.y, centered.x);

    // Body is shrunk so the corona and prominences fit inside the canvas.
    float body_r = 0.28;
    float canvas_edge = 0.50;

    // Remap UVs so the body fills the same [0,0.5] normalized space.
    vec2 s_uv = centered / (body_r * 2.0) + 0.5;
    float s_d = distance(s_uv, vec2(0.5));
    float ang01 = angle / 6.2832 + 0.5;
    float glow_pulse = 1.0 + 0.12 * sin(t) + 0.06 * sin(t * 2.15);

    // === CORONA ===
    // Measured in stellar radii, the way coronal brightness is actually
    // described. Two inverse-power terms: a very steep one that dies within a
    // fraction of a radius (the bright ring hugging the limb) and a shallow
    // one that carries a faint tail outward. A single mid exponent gives the
    // flat, painted-on halo \u2014 the sum is what makes it read as light.
    // x >= 1 by construction, so the negative exponents never see a base
    // below zero, which would be undefined in GLSL ES 1.0.
    float x = max(d_circle / body_r, 1.0);
    float near = pow(x, -7.0);
    float far  = pow(x, -2.3);

    // Streamers are denser near the magnetic equator and open into shorter
    // brushes at the poles, so the corona is wider than it is tall.
    float tiltA = u_seed2 * 0.0628;
    float eq = 1.0 - 0.42 * abs(sin(angle - tiltA));

    // Low-frequency angular structure: a few wide plumes, not many thin spikes.
    // It modulates only the far term, so the limb ring stays smooth and
    // unbroken and the structure appears as you move outward.
    float s1 = fbm_s(vec2(ang01 * 4.0, t * 0.03), 4, u_seed5, 4.0);
    float s2 = fbm_s(vec2(ang01 * 11.0, t * 0.05), 3, u_seed6, 11.0);
    float plume = 0.45 + 1.25 * pow(clamp(s1 * 1.25 + s2 * 0.4, 0.0, 1.0), 1.6);

    // Faint radial threading, strongest far out where the plumes live.
    float thread = fbm_s(vec2(ang01 * 55.0, d_circle * 1.6 - t * 0.04), 2, u_seed6, 55.0);
    float threading = 0.80 + 0.40 * thread;

    float corona = near * 0.55 + far * eq * plume * threading * 0.42;
    // The frame is square; without this the faint tail would clip as a box.
    corona *= smoothstep(canvas_edge, canvas_edge * 0.72, d_circle);
    corona *= glow_pulse;

    // Hot and dense at the limb, thinning to the pale glow slot outward.
    vec3 cor_col = mix(u_col4.rgb, u_col0.rgb, clamp(near * 2.2, 0.0, 1.0));
    vec4 result = vec4(cor_col, clamp(corona, 0.0, 1.0) * 0.85 * u_col4.a);

    // === SPICULES ===
    // A fur of short jets standing on the limb, only a few pixels deep. Both
    // octaves wrap on themselves around the circle (85 against a wrap size of
    // 85, 20 against 20), so there is no seam.
    float sp_hi = fbm_s(vec2(ang01 * 85.0, t * 0.10), 2, u_seed6, 85.0);
    float sp_lo = fbm_s(vec2(ang01 * 20.0, t * 0.06), 3, u_seed6, 20.0);
    float sp_len = 0.005 + 0.024 * sp_hi * (0.4 + sp_lo);
    float sp_a = smoothstep(body_r + sp_len, body_r, d_circle) * step(body_r - 0.004, d_circle);
    result = alphaBlend(result, vec4(u_col1.rgb, sp_a * 0.85));

    // === PROMINENCES ===
    // Five loops. Each is an arc of a circle whose centre sits just outside
    // the limb, so the loop rises, curves over and comes back down.
    float prom = 0.0;
    float prom_hot = 0.0;
    for (int i = 0; i < 5; i++) {
        float fi = float(i);
        float ha = rand_s(vec2(fi, 3.0), u_seed3, 8.0);
        float hs = rand_s(vec2(fi, 9.0), u_seed3, 8.0);
        float hl = rand_s(vec2(fi, 5.0), u_seed3, 8.0);
        // Slow drift + a per-loop life cycle so they grow and fade, not blink.
        float pa = (ha + t * 0.012 + fi * 0.2) * 6.2832;
        float life = 0.5 - 0.5 * cos((t * 0.16 + hs) * 6.2832);
        float rad = (0.032 + 0.070 * hl) * (0.35 + 0.65 * life);
        vec2 c = vec2(cos(pa), sin(pa)) * (body_r * 0.96);
        float dl = abs(length(centered - c) - rad);
        float thick = 0.006 + 0.010 * hl;
        // Anchored ON the limb, so only the outer half of the ring survives the
        // clip and it reads as an arc rising from the surface, not a bubble.
        float outside = step(body_r, d_circle);
        float band = smoothstep(thick, thick * 0.25, dl) * outside;
        prom = max(prom, band * (0.45 + 0.55 * life));
        prom_hot = max(prom_hot, smoothstep(thick * 0.5, 0.0, dl) * outside * life);
    }
    // Prominences are cool, dense plasma seen against the corona: red, not white.
    result = alphaBlend(result, vec4(u_col2.rgb, prom * 0.95));
    result = alphaBlend(result, vec4(u_col1.rgb, prom_hot * 0.55));

    // === CHROMOSPHERE ===
    float rim_a = smoothstep(body_r + 0.007, body_r + 0.002, d_circle)
                * smoothstep(body_r - 0.005, body_r - 0.001, d_circle);
    result = alphaBlend(result, vec4(u_col0.rgb, rim_a * 0.8));

    // === STAR SURFACE (voronoi granulation) ===
    float star_a = step(d_circle, body_r);
    vec2 star_pix = rotate2d(s_uv, u_rotation);
    star_pix = spherify(star_pix);

    float n = cells(star_pix + vec2(t, 0.0), 10.0, 2.0);
    n *= cells(star_pix + vec2(t * 0.5, 0.0), 20.0, 2.0);
    n *= 2.0;
    n = clamp(n, 0.0, 1.0);

    float interp = floor(n * 3.0) / 3.0;
    vec4 star_col = sampleRamp4(interp, u_col0, u_col1, u_col2, u_col3);
    float limb = 1.0 - 0.62 * pow(clamp(s_d / 0.5, 0.0, 1.0), 2.6);
    star_col.rgb = mix(u_col3.rgb, star_col.rgb, limb);
    result = alphaBlend(result, vec4(star_col.rgb, star_a * star_col.a));

    // === FLARE LAYER ===
    float flare_scale = 1.2;
    vec2 flare_uv = (s_uv - 0.5) / flare_scale + 0.5;
    float flare_d = distance(flare_uv, vec2(0.5));
    float flare_sz = 2.0;

    // Angle as a fraction of a turn, scaled so one full turn spans exactly
    // flare_sz \u2014 the wrap period of rand_s. Feeding a raw atan() in leaves the
    // branch cut at +/-pi in a different hash cell from its own neighbour, and
    // the pattern discontinues along that radius.
    float flare_turn = fract((angle - u_rotation) / 6.2832 + 0.5) * flare_sz;
    vec2 flare_circleUV = vec2(flare_d, flare_turn);

    float fn = fbm_s(flare_circleUV * flare_sz + t * 0.5, 4, u_seed4, flare_sz);
    float fnc = circlePattern(flare_circleUV * 1.0 + t * 0.5 + fn, 2.0, 1.0, u_seed4, flare_sz);
    fnc *= 1.5;
    float fn2 = fbm_s(flare_circleUV * flare_sz + t * 0.5 + vec2(100.0, 100.0), 4, u_seed4, flare_sz);
    fnc -= fn2 * 0.1;

    float flare_a = 0.0;
    float storm_w = 0.2;
    float storm_dw = 0.07;
    float in_storm = step(fnc, 1.0 - flare_d);
    float edge_a = step(storm_w - storm_dw + flare_d, fnc);
    float full_a = step(storm_w + flare_d, fnc);
    flare_a = in_storm * max(edge_a, full_a);

    float flare_interp = floor(fn2 + fnc);
    vec4 flare_col = sampleRamp4(clamp(flare_interp, 0.0, 1.0), u_col0, u_col1, u_col2, u_col3);
    flare_a *= step(fn2 * 0.25, flare_d);
    flare_a *= step(d_circle, canvas_edge);
    result = alphaBlend(result, vec4(flare_col.rgb, flare_a * flare_col.a));

    gl_FragColor = result;
}
`;var Xt=t=>t<=.04045?t/12.92:Math.pow((t+.055)/1.055,2.4),Z=t=>t<=.0031308?12.92*t:1.055*Math.pow(t,.4166666666666667)-.055;function Q(t,e,o){let r=Xt(t),a=Xt(e),s=Xt(o),l=Math.cbrt(.4122214708*r+.5363325363*a+.0514459929*s),n=Math.cbrt(.2119034982*r+.6806995451*a+.1073969566*s),i=Math.cbrt(.0883024619*r+.2817188376*a+.6299787005*s),d=.2104542553*l+.793617785*n-.0040720468*i,f=1.9779984951*l-2.428592205*n+.4505937099*i,m=.0259040371*l+.7827717662*n-.808675766*i,_=Math.atan2(m,f)*180/Math.PI;return{L:d,C:Math.hypot(f,m),h:_<0?_+360:_}}function qt(t){let e=t.h*Math.PI/180,o=t.C*Math.cos(e),r=t.C*Math.sin(e),a=(t.L+.3963377774*o+.2158037573*r)**3,s=(t.L-.1055613458*o-.0638541728*r)**3,l=(t.L-.0894841775*o-1.291485548*r)**3;return[Z(4.0767416621*a-3.3077115913*s+.2309699292*l),Z(-1.2684380046*a+2.6097574011*s-.3413193965*l),Z(-.0041960863*a-.7034186147*s+1.707614701*l)]}var Ue=t=>t.every(e=>e>=-1e-4&&e<=1.0001);function J(t){let e=qt(t);if(Ue(e))return e.map(a=>Math.min(1,Math.max(0,a)));let o=0,r=t.C;for(let a=0;a<16;a++){let s=(o+r)/2;e=qt({L:t.L,C:s,h:t.h}),Ue(e)?o=s:r=s}return e=qt({L:t.L,C:o,h:t.h}),e.map(a=>Math.min(1,Math.max(0,a)))}function Vt(t){let e=Math.min(25e3,Math.max(1667,t)),o=e*e,r=o*e,a=e<4e3?-266123900/r-234358.9/o+877.6956/e+.17991:-3025846900/r+21070379e-1/o+222.6347/e+.24039,s=a*a,l=s*a,n=e<2222?-1.1063814*l-1.3481102*s+2.18555832*a-.20219683:e<4e3?-.9549476*l-1.37418593*s+2.09137015*a-.16748867:3.081758*l-5.8733867*s+3.75112997*a-.37001483,i=a/n,d=(1-a-n)/n,f=3.2404542*i-1.5371385-.4985314*d,m=-.969266*i+1.8760108+.041556*d,_=.0556434*i-.2040259+1.0572252*d,g=Math.max(f,m,_,1e-6);return[Z(Math.max(0,f/g)),Z(Math.max(0,m/g)),Z(Math.max(0,_/g))]}function tt(t,e,o){let r=t.h*Math.PI/180,a=e.h*Math.PI/180,s=t.C*Math.cos(r),l=t.C*Math.sin(r),n=e.C*Math.cos(a),i=e.C*Math.sin(a),d=s+(n-s)*o,f=l+(i-l)*o,m=Math.atan2(f,d)*180/Math.PI;return{L:t.L+(e.L-t.L)*o,C:Math.hypot(d,f),h:m<0?m+360:m}}var et=[{name:"M",weight:.22,temp:[2400,3700]},{name:"K",weight:.18,temp:[3700,5200]},{name:"G",weight:.16,temp:[5200,6e3]},{name:"F",weight:.13,temp:[6e3,7500]},{name:"A",weight:.08,temp:[7500,1e4]},{name:"B",weight:.04,temp:[1e4,18e3]},{name:"O",weight:.01,temp:[18e3,25e3]},{name:"crimson",weight:.07,temp:[3e3,4200],hue:33,chroma:1.15},{name:"violet",weight:.06,temp:[3800,5200],hue:310,chroma:1.25},{name:"azure",weight:.05,temp:[8e3,14e3],hue:255,chroma:1.25}],Uo=.35,Yt=["star1","star2","star3","star4","glow"],Fe={star1:1.1,star2:1,star3:.86,star4:.74,glow:1.2},Fo=3400;function Do(t){let e=et.reduce((r,a)=>r+a.weight,0),o=0;for(let r of et)if(o+=r.weight/e,t<o)return r;return et[et.length-1]}function jt(t){return Do($(t,19))}function De(t){let e=jt(t);return e.temp[0]+(e.temp[1]-e.temp[0])*$(t,20)}var Xe=t=>Q(...Vt(t)),Wt=null;function Xo(t){if(!Wt){let e={},o={},r={};for(let s of Yt){let[l,n,i]=t[s];e[s]=Q(l,n,i),o[s]=Xe(Fo*Fe[s]).C}let a=e.star2.h;for(let s of Yt)r[s]=((e[s].h-a)%360+540)%360-180;Wt={ref:e,norm:o,hueOffset:r}}return Wt}function Zt(t,e,o){if(!(e>0))return{...o};let{ref:r,norm:a,hueOffset:s}=Xo(o),l=jt(t),n=De(t),i=Math.min(1,Math.max(0,e)),d={};for(let f of Yt){let m=r[f],_;if(l.hue!==void 0)_={L:m.L,C:m.C*(l.chroma??1),h:l.hue+s[f]*Uo};else{let O=Xe(n*Fe[f]),E=Math.min(3,Math.max(.3,m.C/Math.max(a[f],1e-4)));_={L:m.L,C:O.C*E,h:O.h}}let g=tt(m,_,i),[L,C,M]=J(g);d[f]=[L,C,M,o[f][3]]}return d}var qe={type:c.Star,mode:"standalone",uvScaling:1,standaloneGlsl:Ne,palette:x[c.Star],seededPalette:Zt,colorSlots:S[c.Star],loopLCM:v[c.Star],defaults:{colorVariation:1}};var Ve=`
uniform float u_incl;

const float GX_ARMS  = 2.0;
const float GX_PITCH = 3.4;
const float GX_CLUMP = 0.78;

mat2 gx_rot(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }

// A density wave is a pattern, not matter: it turns at one rigid speed. The
// sin term is the bounded shear of material passing through it. An unbounded
// 1/r term would wind the spiral tighter forever and read as a collapse.
float gx_pattern(float r, float t) {
    return t * 0.55 + 0.20 * sin(t * 0.45 - r * 3.2);
}

float gx_stars(vec2 uv, float density, float s) {
    vec2 g = floor(uv * density);
    vec2 f = fract(uv * density) - 0.5;
    float h  = rand_s(g, s, density);
    float h2 = rand_s(g + vec2(19.0, 7.0), s, density);
    float d  = length(f - (vec2(h2, fract(h * 7.3)) - 0.5) * 0.7);
    return step(0.88, h) * smoothstep(0.18, 0.0, d) * (0.35 + h2 * 0.65);
}

void main() {
    vec2 uv = (floor(v_pos * u_pixels) / u_pixels) + 0.5;
    float t = u_time * u_time_speed;

    float ci = clamp(u_incl, 0.16, 1.0);
    float edge = 1.0 - smoothstep(0.28, 0.95, ci);   // 0 face-on -> 1 edge-on

    // Screen space, de-rotated by the galaxy's position angle.
    vec2 p = gx_rot(u_seed1 * 0.0628 + u_rotation) * (uv - 0.5);
    // Disc-plane coordinates: un-projecting y by cos(inclination) is a real
    // tilt, not a squash, so the arms foreshorten correctly.
    vec2 nq = vec2(p.x, p.y / ci) * 2.0;
    float r = length(nq);
    if (r > 1.5 && length(p) > 0.42) { gl_FragColor = vec4(0.0); return; }

    float a     = atan(nq.y, nq.x);
    float spin  = gx_pattern(min(r, 1.5), t);
    float logr  = log(max(r, 0.03));
    // +logr winds the arms the other way from a trailing spiral, which is what
    // makes the crests sweep inward toward the core rather than out of frame.
    float phase = GX_ARMS * (a + spin) + logr * GX_PITCH * GX_ARMS;

    float wave = pow(cos(phase) * 0.5 + 0.5, 2.2);

    // Noise sampled in the spiral frame, so clumps and dust ride with the arms.
    vec2 wq = gx_rot(-logr * GX_PITCH + spin) * nq;
    float clump = fbm_s(wq * 11.0 + 3.0, 4, u_seed2, 20.0);
    float knots = fbm_s(wq * 30.0 + 9.0, 3, u_seed3, 20.0);
    float haze  = fbm_s(wq *  5.0,       3, u_seed4, 20.0);

    float env = smoothstep(0.07, 0.36, r) * (1.0 - smoothstep(0.55, 1.10, r));
    float arm = wave * env * mix(0.55, clump * 2.0, GX_CLUMP);

    float disc = (1.0 - smoothstep(0.12, 1.10, r)) * (0.26 + haze * 0.92);

    // Bulge and core live in screen space: a spheroid stays round as the disc
    // tilts away, which is what sells the third dimension.
    float by    = 0.150 * mix(1.0, 0.62, edge);
    float rb    = length(vec2(p.x / 0.150, p.y / by));
    float bulge = exp(-rb * rb * 1.55);
    float core  = exp(-rb * rb * 9.0);
    float halo  = exp(-(p.x * p.x / 0.055 + p.y * p.y / mix(0.055, 0.017, edge)));

    // Spiral dust on the trailing edge of each crest.
    float dust = pow(cos(phase - 0.7) * 0.5 + 0.5, 3.5) * env * (0.4 + clump)
               * smoothstep(0.22, 0.48, r);
    // A single dust lane across the disc plane, only once it is tilted enough
    // for the near side to cross in front of the bulge.
    float wob  = fbm_s(vec2(p.x * 7.0 + 4.0, 1.0), 3, u_seed4, 20.0);
    float lw   = (0.012 + 0.011 * wob) * mix(2.4, 1.0, edge);
    // Squared by multiplication, not pow(): pow() with a negative base is
    // undefined in GLSL ES 1.0 and returns NaN on some drivers.
    float ly   = p.y / lw;
    float lane = exp(-ly * ly)
               * (1.0 - smoothstep(0.24, 0.46, abs(p.x)))
               * smoothstep(0.03, 0.14, abs(p.x)) * edge;

    float pts = gx_stars(uv, 115.0, u_seed5) * (0.24 + (arm + disc) * 1.7);

    vec3 light = vec3(0.0);
    light += u_col6.rgb * halo * 0.18;
    light += u_col3.rgb * disc * mix(0.30, 0.52, edge);
    light += mix(u_col3.rgb, u_col2.rgb, smoothstep(0.22, 1.05, arm)) * arm * 1.05;
    light += u_col4.rgb * arm * smoothstep(0.46, 0.74, knots) * 2.10;
    light += u_col1.rgb * bulge * 1.05;
    light += u_col0.rgb * core  * 1.50;
    light += vec3(1.0)  * pts   * 0.50;

    float shield = 1.0 - core;
    light *= 1.0 - dust * 0.55 * shield - lane * 0.85;
    light  = mix(light, u_col5.rgb, clamp(dust * 0.20 + lane * 0.32, 0.0, 1.0) * shield);

    // Brightness-driven alpha: the body fades out as light, with no alpha ring.
    float lum = max(light.r, max(light.g, light.b));
    gl_FragColor = vec4(light / max(lum, 0.0001), clamp(lum, 0.0, 1.0));
}
`;var at=[{name:"classic blue",weight:.5,hue:264,jitter:14,pop:[.6,1],warm:[-.2,.3],dust:[.4,.8]},{name:"anemic gold",weight:.2,hue:85,jitter:16,pop:[0,.35],warm:[.3,1],dust:[.2,.5]},{name:"teal",weight:.18,hue:205,jitter:12,pop:[.5,.9],warm:[-.4,.2],dust:[.3,.7]},{name:"violet",weight:.12,hue:315,jitter:14,pop:[.45,.85],warm:[-.1,.5],dust:[.5,.9]}],We=["core","bulge","arm1","arm2","knot","dust","halo"],qo=["arm1","arm2","knot","halo"],ot=(t,e,o)=>t+(e-t)*o;function Vo(t){let e=at.reduce((r,a)=>r+a.weight,0),o=0;for(let r of at)if(o+=r.weight/e,t<o)return r;return at[at.length-1]}var wt=null;function Wo(t){if(!wt){wt={};for(let e of We){let[o,r,a]=t[e];wt[e]=Q(o,r,a)}}return wt}function Qt(t,e,o){if(!(e>0))return{...o};let r=Wo(o),a=Vo($(t,13)),s=($(t,14)*2-1)*a.jitter,l=ot(a.pop[0],a.pop[1],$(t,15)),n=ot(a.warm[0],a.warm[1],$(t,16)),i=ot(a.dust[0],a.dust[1],$(t,17)),d=.5+$(t,18),f=a.hue+s-r.arm1.h,m={};for(let _ of We){let g=r[_],L;if(qo.includes(_)){let P=((g.h-r.arm1.h)%360+540)%360-180,G=_==="knot"?1:d,V=_==="knot"?.2+1.1*l:_==="halo"?.7+.3*l:.7+.45*l;L={L:g.L+(_==="knot"?(l-.5)*.06:0),C:g.C*V,h:r.arm1.h+f+P*G}}else _==="dust"?L={L:g.L*ot(1.7,.5,i),C:g.C*ot(.7,1.3,i),h:g.h+n*10}:L={L:g.L+n*.012,C:g.C*(.9+.25*n),h:g.h+n*(_==="bulge"?15:12)};let C=tt(g,L,Math.min(1,Math.max(0,e))),[M,O,E]=J(C);m[_]=[M,O,E,o[_][3]]}return m}var Ye={type:c.Galaxy,mode:"standalone",uvScaling:1,standaloneGlsl:Ve,palette:x[c.Galaxy],seededPalette:Qt,colorSlots:S[c.Galaxy],loopLCM:v[c.Galaxy],defaults:{inclinationMin:12,inclinationMax:74,colorVariation:.35}};var je={type:c.BlackHole,mode:"multipass",uvScaling:1,palette:x[c.BlackHole],colorSlots:S[c.BlackHole],loopLCM:v[c.BlackHole],defaults:{}};var Ze={type:c.Nebula,mode:"canvas2d",uvScaling:1,palette:{},colorSlots:[],loopLCM:v[c.Nebula],defaults:{}};var Tt={[c.TerrainWet]:Le,[c.TerrainDry]:Ae,[c.Aquatic]:Ge,[c.Barren]:Oe,[c.GasGiant]:Ie,[c.GasGiantRinged]:ke,[c.Molten]:ze,[c.Ice]:$e,[c.Star]:qe,[c.Galaxy]:Ye,[c.BlackHole]:je,[c.Nebula]:Ze},Rt=class{constructor(e){this.noiseTexture=null,this.noiseImage=null,this.canvas=e||document.createElement("canvas");let o=this.canvas.getContext("webgl",{premultipliedAlpha:!1,alpha:!0,antialias:!1,preserveDrawingBuffer:!0});if(!o)throw new Error("WebGL not supported");this.gl=o;let r=o.createBuffer();if(!r)throw new Error("Failed to create buffer");this.quadVBO=r,o.bindBuffer(o.ARRAY_BUFFER,r),o.bufferData(o.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),o.STATIC_DRAW),this.fallbackTexture=de(o);let a=_e(128);this.noiseTexture=Gt(o,a),this.shaderRenderer=new _t(o,this.quadVBO,this.fallbackTexture),this.shaderRenderer.setNoiseTexture(this.noiseTexture),this.bhRenderer=new mt(o,this.quadVBO)}async precompile(e){let o=e||Object.values(c).filter(r=>r!==c.BlackHole&&r!==c.Nebula);for(let r of o){let a=Tt[r];!a||a.mode==="multipass"||a.mode==="canvas2d"||(this.shaderRenderer.precompile(a),await new Promise(s=>setTimeout(s,0)))}}async loadNoiseTexture(e){let o=await me(e);this.noiseImage=o,this.setNoiseTexture(o),this.bhRenderer.setNoiseImage(o)}setNoiseTexture(e){let o=this.gl;this.noiseTexture&&o.deleteTexture(this.noiseTexture),this.noiseTexture=Gt(o,e),this.shaderRenderer.setNoiseTexture(this.noiseTexture)}render(e,o){let r=this.gl,a=e.resolution||512,s=e.type;if(s===c.Nebula)return Dt(e.seed,a,e.colors);if((this.canvas.width!==a||this.canvas.height!==a)&&(this.canvas.width=a,this.canvas.height=a),r.viewport(0,0,a,a),s===c.BlackHole){let n=Tt[c.BlackHole],i=n.palette,d=e.colors||{},f={};for(let _ of n.colorSlots)f[_]=d[_]||i[_];let m=e.timeSpeed??.1;return this.bhRenderer.render(f,o,m),this.canvas}let l=Tt[s];if(!l)throw new Error(`Unknown celestial type: ${s}`);return this.shaderRenderer.render(l,e,o),this.canvas}renderToImageData(e,o){this.render(e,o);let r=this.gl,a=this.canvas.width,s=this.canvas.height,l=new Uint8Array(a*s*4);r.readPixels(0,0,a,s,r.RGBA,r.UNSIGNED_BYTE,l);let n=a*4,i=new Uint8Array(n);for(let d=0;d<Math.floor(s/2);d++){let f=d*n,m=(s-1-d)*n;i.set(l.subarray(f,f+n)),l.copyWithin(f,m,m+n),l.set(i,m)}return new ImageData(new Uint8ClampedArray(l.buffer),a,s)}getCanvas(){return this.canvas}getLoopDuration(e,o){let r=o??.1,a=v[e];return a?a/r:0}static getCelestialTypes(){return Object.values(c)}static getColorSlots(e){return[...S[e]||[]]}static getDefaultPalette(e){return{...x[e]||{}}}static getSeededPalette(e,o,r){let a=Tt[e];if(!a)throw new Error(`Unknown celestial type: ${e}`);let s=r??a.defaults.colorVariation??0;return!a.seededPalette||!(s>0)?{...a.palette}:a.seededPalette(o,s,a.palette)}dispose(){let e=this.gl;this.shaderRenderer.dispose(),this.bhRenderer.dispose(),e.deleteBuffer(this.quadVBO),e.deleteTexture(this.fallbackTexture),this.noiseTexture&&e.deleteTexture(this.noiseTexture)}};return bo(Yo);})();
