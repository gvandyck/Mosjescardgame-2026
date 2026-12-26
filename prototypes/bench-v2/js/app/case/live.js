/* The insides that are drawn by the graphics card at the exact size of the screen: no pictures.
   Every look is a small shader below. The spiral galaxy: Cosmos by Eluvade (MIT). Drawn once, then it stands still.
   p = place in the case, 1 = the width of one slab, 0 = the middle, y goes up. */
window.MosjesCaseLive = (() => {
  const NOISE = `
precision highp float;
uniform vec2 size; uniform float unit, seed;
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 h3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
const mat2 R = mat2(.8, .6, -.6, .8);
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 7; i++) { s += a * noise(p); p = R * p * 2.03 + 17.3; a *= .5; } return s; }
float ridge(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 6; i++) { float n = 1. - abs(noise(p) * 2. - 1.); s += a * n * n; p = R * p * 2.07 + 9.1; a *= .5; } return s; }
/* smooth noise with a soft slope everywhere, for waves */
vec2 g2(vec2 i) { float a = h1(i) * 6.2832; return vec2(cos(a), sin(a)); }
float wave(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(dot(g2(i), f), dot(g2(i + vec2(1, 0)), f - vec2(1, 0)), u.x), mix(dot(g2(i + vec2(0, 1)), f - vec2(0, 1)), dot(g2(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y); }
/* the slope of calm water: 16 long, soft waves from all sides, so nothing repeats */
vec2 slope(vec2 p) { vec2 s = vec2(0); float k = 2.9; for (int i = 0; i < 16; i++) { float t = float(i), a = t * 2.4 + 1.3 * h1(vec2(t, seed)); vec2 d = vec2(cos(a), sin(a));
  s += d * exp(-k * k * .0052) * cos(dot(d, p) * k + 6.2832 * h1(vec2(seed + 9., t))); k *= 1.15; } return s; }
#define DITHER (h1(gl_FragCoord.xy) - .5) / 160.
`;
  const SPACE = `
uniform float amount, band; uniform vec3 deep, colA, colB, hot;
/* one layer of stars: at most one per cell, most of them faint */
vec3 stars(vec2 p, float cells, float chance, float r, float power) {
  vec3 c = vec3(0); vec2 g = p * cells, id = floor(g);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 i = id + vec2(x, y); vec3 k = h3(i + seed * 7.); if (h1(i + seed + 91.7) > chance) continue;
    float d = length(g - i - .15 - k.xy * .7) / cells;
    float m = pow(k.z, 4.) * .9 + .1, rr = max(r * (.55 + m * .8), .62 / unit);
    vec3 tint = mix(vec3(1., .8, .62), vec3(.66, .8, 1.), smoothstep(.15, .75, h1(i + 3.3)));
    c += tint * power * m * (exp(-d * d / (rr * rr)) + .05 * m * rr * rr / (d * d + rr * rr * 2.) * smoothstep(.34 / cells, .0, d));
  }
  return c; }
void main() {
  vec2 p = (gl_FragCoord.xy - size * .5) / unit; vec2 q = p * .42 + seed;
  vec2 w1 = vec2(fbm(q * 1.1), fbm(q * 1.1 + 5.2)), w2 = vec2(fbm(q * 1.4 + 2.6 * w1 + 1.7), fbm(q * 1.4 + 2.6 * w1 + 8.3));
  float cloud = fbm(q * 1.5 + 2.2 * w2), fine = ridge(q * 2.4 + 1.5 * w2);
  float across = dot(p, normalize(vec2(-.52, .85))) + (w1.x - .5) * 1.1;
  float lane = mix(1., exp(-across * across * .85), band);
  float gas = smoothstep(.40, .82, cloud + (lane - .5) * .22) * lane;
  float dust = smoothstep(.45, .78, fbm(q * 2.6 + 3.1 * w1 + 40.)) * lane;
  vec3 col = deep * (.55 + .9 * cloud);
  col += amount * gas * mix(colA, colB, smoothstep(.36, .66, w2.x)) * (.45 + 1.15 * fine);
  col += amount * hot * pow(gas, 2.6) * pow(fine, 2.) * 1.5;
  col += amount * .22 * colA * smoothstep(.3, .8, w1.y) * lane;
  col *= 1. - .72 * dust;
  float see = 1. - .75 * dust;
  col += see * stars(p, 26., .55 + .4 * band * lane, .0034, .75);
  col += see * stars(p + 3.1, 11., .42, .0048, 1.2);
  col += stars(p + 7.7, 3.2, .34, .0085, 1.7);
  col = 1. - exp(-col * 1.25);
  col = pow(col, vec3(.92));
  gl_FragColor = vec4(col + (h1(gl_FragCoord.xy) - .5) / 200., 1.);
}`;

  /* light through real waves: every bit of light is bent by the surface and lands somewhere on the bottom (the web of bright lines) */
  const LIGHT_V = `#version 300 es

NOISE_HERE
uniform vec2 cells, nudge; uniform float bend; out float power;
/* where the light at q lands; the focus changes slowly over the case */
vec2 land(vec2 q) { return q - bend * (1. + .22 * sin(q.x * .9 + q.y * .5 + seed) * sin(q.y * 1.1 - q.x * .35 + 2.)) * slope(q); }
void main() {
  int n = gl_VertexID / 6, k = gl_VertexID % 6; ivec2 c = ivec2(cells);
  vec2 cell = vec2(n % c.x, n / c.x) + vec2((k == 1 || k == 2 || k == 4) ? 1 : 0, (k == 2 || k == 4 || k == 5) ? 1 : 0);
  vec2 span = size / unit + 1.6, q = ((cell + nudge * 1.2) / cells - .5) * span; const float e = .01;
  vec2 o = land(q), x = (land(q + vec2(e, 0)) - o) / e, y = (land(q + vec2(0, e)) - o) / e;
  power = 1. / max(abs(x.x * y.y - x.y * y.x), .04);
  gl_Position = vec4((o * unit + nudge) / size * 2., 0., 1.);
}`;
  const LIGHT_F = `#version 300 es
precision highp float; in float power; uniform vec3 tint; out vec4 o; void main() { o = vec4(tint * power, 1.); }`;
  const WATER = `
uniform sampler2D light;
void main() {
  vec2 uv = gl_FragCoord.xy / size, p = (gl_FragCoord.xy - size * .5) / unit;
  float far = smoothstep(-.15, 1.05, uv.y + (fbm(p * .45 + 3.) - .5) * .55);
  /* the web, softer where it is deeper */
  float r = mix(.030, .0125, far) * unit; vec3 l = texture2D(light, uv, .5).rgb, glow = vec3(0); float sum = 1.;
  for (int i = 1; i < 12; i++) { float t = float(i), a = t * 2.4; vec2 d = vec2(cos(a), sin(a)) * sqrt(t / 11.) / size; float g = exp(-t * .24);
    l += g * texture2D(light, uv + d * r, .8).rgb; sum += g; glow += texture2D(light, uv + d * unit * .16, 4.).rgb / 11.; }
  l /= sum;
  vec3 base = mix(vec3(.003, .022, .062), vec3(.006, .120, .200), far);
  vec3 line = pow(max(l - .8, 0.), vec3(1.15)); line = line / (1. + line * .045);
  vec3 col = base * (.45 + .38 * min(l, 1.6) + .35 * glow) + vec3(.022, .118, .140) * line * mix(.16, .62, far) + vec3(.012, .016, .014) * line * line * mix(.05, .5, far);
  /* a faint shine of the sky on the surface */
  vec2 s = slope(p * .55 + 30.); float sky = smoothstep(.2, 3.6, dot(s, normalize(vec2(-.35, .8))));
  col += vec3(.012, .10, .14) * sky * sky * .5 * far;
  col *= .72 + .56 * fbm(p * .8 + 8.);
  gl_FragColor = vec4(pow(1. - exp(-col * 1.5), vec3(.82)) + DITHER, 1.);
}`;
  const FIRE = `
/* rolling, curling air: each turn bends the place a little more, finer every time */
vec2 swirl(vec2 p, float amount) { float f = 1.5; mat2 m = R;
  for (int i = 0; i < 7; i++) { vec2 d = m * p * f; p += amount * (.55 + .9 * noise(m * p * .9 + float(i) * 7.1)) * sin(d.y + float(i) * 2.4 + seed) * vec2(m[0][0], m[1][0]) / f; m = m * R; f *= 1.48; } return p; }
/* one sheet of flames: x = heat, y = fine bright threads. tall: how high the tongues reach, wide: how many next to each other */
vec2 sheet(vec2 p, float y, float wide, float tall, float k) {
  vec2 q = swirl(vec2(p.x * wide, y * wide * .50) + k * 11.3 + seed, .40 + .15 * min(y, 2.5));
  float reach = tall * (.34 + 1.2 * noise(vec2(q.x * .95, k * 5. + q.y * .16)));
  float up = y / reach, body = fbm(vec2(q.x * 1.9, q.y * .62) + k), fold = ridge(vec2(q.x * 1.7, q.y * .50) + k * 3.);
  float hair = ridge(vec2(q.x * 4.2, q.y * .85) + k * 7.);
  float h = smoothstep(.0, .85, body * 1.5 + fold * .62 - .44 - up * .60 - .022 * y * y);
  return vec2(h * (.10 + 1.15 * fold * fold + .35 * hair * fold), h * pow(hair, 3.) * (.5 + fold)); }
/* glowing sparks: round, a little longer upward, each one whole inside its own cell */
vec3 sparks(vec2 p, float cells, float chance, float r) {
  vec3 c = vec3(0); vec2 g = p * cells, id = floor(g);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 n = id + vec2(i, j); vec3 k = h3(n + seed * 3. + cells), t = h3(n + 47.3 + cells); if (t.x > chance) continue;
    vec2 d = (g - n - .2 - k.xy * .6) / cells; float a = (t.y - .5) * 1.1; d = mat2(cos(a), -sin(a), sin(a), cos(a)) * d; d.y *= mix(1., .42, t.z * t.z);
    float m = .25 + .75 * k.z * k.z, rr = max(r * (.45 + .55 * m), .7 / unit), l = length(d), edge = smoothstep(.75 / cells, 0., l);
    c += m * (mix(vec3(1.5, .34, .05), vec3(2.2, 1.25, .45), m) * exp(-l * l / (rr * rr)) * 1.5 + vec3(.55, .12, .02) * exp(-l / (rr * 3.2)) * .42 * edge);
  }
  return c; }
void main() {
  vec2 p = (gl_FragCoord.xy - size * .5) / unit; float v = gl_FragCoord.y / size.y, y = gl_FragCoord.y / unit;
  vec2 a = sheet(p, y, .62, 4.6, 1.), b = sheet(p, y, .95, 3.0, 2.), c = sheet(p, y, 1.5, 1.7, 3.);
  float heat = a.x * .62 + b.x * .56 + c.x * .46, thread = a.y * .55 + b.y * .5 + c.y * .35; heat = heat * 1.05 + thread * .85; heat = heat / (1. + .10 * heat * heat);
  vec3 col = vec3(1.55 * pow(heat, 1.35), .80 * pow(heat, 2.5), .30 * pow(heat, 4.6)) * 1.35;
  /* smoke above, lit from below */
  vec2 s = swirl(p * vec2(.62, .50) + 47., .55); float smoke = fbm(R * s * 1.5), wisps = ridge(R * s * vec2(1.9, 1.5) + 5.);
  float lit = exp(-v * 1.15), thick = smoothstep(.26, .80, smoke);
  col += (vec3(.50, .120, .036) * thick * (.22 + 2.7 * wisps * wisps) + vec3(.050, .011, .006)) * lit * (1. - .6 * clamp(heat, 0., 1.));
  float rise = 1. - .55 * v;
  col += (sparks(p + 2.2, 1.9, .42, .019) + sparks(p + 5.3, 3.1, .24, .011) + sparks(p + 9.1, 5.3, .13, .007) * .8) * rise * smoothstep(.02, .3, v);
  gl_FragColor = vec4(pow(1. - exp(-col * 1.35), vec3(.90)) + DITHER, 1.);
}`;
  const AIR = `
float h31(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float noise3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0, 1);
  return mix(mix(mix(h31(i), h31(i + e.yxx), f.x), mix(h31(i + e.xyx), h31(i + e.yyx), f.x), f.y),
             mix(mix(h31(i + e.xxy), h31(i + e.yxy), f.x), mix(h31(i + e.xyy), h31(i + e.yyy), f.x), f.y), f.z); }
/* a heap of round balls: 1 = the middle of a ball, low = the crease between two */
float balls(vec3 p) { vec3 i = floor(p - .5); float m = 1.;
  for (int k = 0; k < 8; k++) { vec3 c = i + vec3(mod(float(k), 2.), mod(floor(float(k) * .5), 2.), floor(float(k) * .25));
    float a = h31(c), b = fract(a * 57.31), g = fract(a * 911.7); vec3 d = p - c - .5 - (vec3(a, b, g) - .5) * .62; m = min(m, dot(d, d)); }
  return 1. - m; }
const mat3 R3 = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);
/* where the clouds are: at most one per cell. Looked up once per pixel: middle, size */
vec4 heap[9];
float sway(float x) { return .26 * sin(x * .85 + seed); }
void find(vec2 p) {
  p.y += sway(p.x); vec2 cs = vec2(1.75, 1.22), g = p / cs; g.x += .5 * mod(floor(g.y), 2.); vec2 id = floor(g);
  for (int k = 0; k < 9; k++) {
    vec2 i = id + vec2(mod(float(k), 3.), floor(float(k) / 3.)) - 1.; vec3 r = h3(i + seed * 3.), r2 = h3(i + seed + 41.);
    heap[k] = vec4((i + vec2(.5 - .5 * mod(i.y, 2.), .5) + (r.xy - .5) * vec2(.7, .6)) * cs, (r2.x - .5) * .5, r2.z < .06 ? 0. : mix(.40, 1.25, r.z * r.z));
  } }
/* round on top and flat below. More than 0 = inside */
float place(vec3 p) { p.y += sway(p.x); float s = -1.;
  for (int k = 0; k < 9; k++) { float size = heap[k].w; if (size == 0.) continue;
    vec3 d = p - heap[k].xyz; d.y += .10 * size; d /= size * vec3(1.05, d.y > 0. ? .72 : .27, .62);
    float b = (1. - length(d)) * size * .62, m = max(.16 - abs(s - b), 0.) / .16; s = max(s, b) + m * m * .04; }
  return s; }
/* the puffs: big round lumps with smaller lumps on them */
float puffs(vec3 p, int n) { float a = .5, s = 0.; p = p * 1.9 + seed * 5.; p += .10 * sin(p.yzx * 2.3);
  for (int i = 0; i < 5; i++) { if (i >= n) break; s += a * (i < 4 ? balls(p) * 1.35 - .30 : noise3(p)); p = R3 * p * 2.17 + 7.3; a *= .46; } return s; }
float body(vec3 p, int n) { float s = place(p); if (s < -.30) return s; return s + (puffs(p, n) - .56) * .78; }
void main() {
  vec2 p = (gl_FragCoord.xy - size * .5) / unit; float v = gl_FragCoord.y / size.y;
  vec3 sky = mix(vec3(.17, .36, .62), vec3(.018, .075, .235), smoothstep(-.1, 1., v + (fbm(p * .3) - .5) * .3));
  /* thin high cloud, combed by the wind */
  vec2 w = mat2(.94, .34, -.34, .94) * p; w = vec2(w.x * .34, w.y) + seed; w.y += (fbm(w * 1.3) - .5) * 1.3;
  float veil = smoothstep(.36, .80, fbm(w + 3.)), comb = fbm(w * vec2(1.5, 3.6) + 20.);
  sky += vec3(.34, .37, .43) * veil * (.10 + 1.55 * comb * comb);
  vec2 bend = vec2(fbm(p * .8 + 4.), fbm(p * .8 + 12.)) - .5;
  find(p + bend * .35); vec3 L = normalize(vec3(-.66, .72, .16)), sum = vec3(0); float through = 1., z = .85 + .05 * h1(gl_FragCoord.xy);
  for (int i = 0; i < 56; i++) {
    if (z < -.85 || through < .05) break;
    vec3 q = vec3(p + bend * .35, z); float f = body(q, 5);
    if (f > 0.) {
      float dens = min(f * 5., 1.) * 24., st = .028, shade = 0., near = 0.;
      for (int k = 1; k <= 4; k++) { if (shade > .24) break; float t = .034 * float(k * k); float o = body(q + L * t, 4 - k / 2); if (k < 3) near += (f - o) / t * .5; shade += clamp(o * 9., 0., 1.) * (.03 * float(k * 2 - 1)); }
      float lit = exp(-shade * 13.), glow = exp(-shade * 3.4), face = smoothstep(-1.1, 1.1, near), a = 1. - exp(-dens * st);
      float low = smoothstep(.10, -.22, body(q + vec3(0, .22, 0), 1) * -1.);
      vec3 c = (vec3(.94, .71, .36) * lit + vec3(.17, .165, .17) * glow) * (.50 + .56 * face) + mix(vec3(.13, .235, .45), vec3(.105, .165, .36), low) * (.8 + .3 * face);
      sum += through * a * c; through *= 1. - a; z -= st;
    } else z -= clamp(-f * .42, .016, .22);
  }
  vec3 col = sum + sky * through;
  gl_FragColor = vec4(pow(col, vec3(.95)) * .81 + DITHER, 1.);
}`;
  const GRASS = `
void main() {
  vec2 p = (gl_FragCoord.xy - size * .5) / unit; float px = .8 / unit, patchy = fbm(p * .7 + seed), wet = fbm(p * 1.9 + seed + 7.);
  vec3 col = vec3(.012, .022, .008);
  for (int k = 0; k < 30; k++) {
    float up = float(k) / 29., cs = .215; vec2 g = R * (p + float(k) * vec2(.618, .377)) / cs; if (mod(float(k), 2.) < .5) g = g.yx; vec2 id = floor(g);
    vec4 best = vec4(0); float top = -1.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 i = id + vec2(x, y); vec3 r = h3(i + float(k) * 31.7 + seed), r2 = h3(i + float(k) * 17.3 + 5.1);
      float a = r.z * 6.2832 + 1.5 * (wave(i * .11 + 3.) + .3); vec2 dir = vec2(cos(a), sin(a)), d = (g - i - r.xy) * cs;
      float len = cs * mix(.55, .98, r2.x), t = dot(d, dir) / len; if (t < 0. || t > 1. || r2.z < top) continue;
      float s = d.x * -dir.y + d.y * dir.x - (r2.y - .5) * .11 * t * t, wd = mix(.0055, .0105, r2.z) * (1. - t * t * .96) * smoothstep(-.12, .2, t);
      float cover = smoothstep(px, -px, abs(s) - wd); if (cover <= .01) continue;
      vec3 c = mix(vec3(.055, .16, .022), vec3(.20, .40, .055), clamp(r2.x * .75 + patchy * .9 - .35, 0., 1.)); c = mix(c, vec3(.42, .44, .13), step(.93, r.x) * .7);
      float n = s / max(wd, .0001); c *= (.30 + .95 * t) * (1. + .34 * n * sign(dir.x + .3)) * (1. - .22 * exp(-n * n * 14.)); c += vec3(.12, .17, .06) * pow(t, 3.) * r2.y;
      best = vec4(c, cover); top = r2.z;
    }
    col = mix(col * (1. - .05 * best.a), best.rgb * mix(.22, 1.05, pow(up, 1.35)), best.a);
  }
  col *= .74 + .58 * smoothstep(.25, .75, patchy); col *= .85 + .3 * wet;
  gl_FragColor = vec4(pow(1. - exp(-col * 1.9), vec3(.80)) + DITHER, 1.);
}`;
  const LAND = `
float relief(vec2 p) { vec2 q = p * .34 + seed; vec2 w = vec2(fbm(q * 1.6), fbm(q * 1.6 + 6.)) - .5; float base = fbm(q * 1.15 + w * .9); float m = ridge(q * 1.9 + w * .8);
  return (base - .47) * 1.5 + m * m * smoothstep(.45, .72, base) * .95; }
void main() {
  vec2 p = (gl_FragCoord.xy - size * .5) / unit; const float e = .011; float h = relief(p); vec2 s = vec2(relief(p + vec2(e, 0)) - h, relief(p + vec2(0, e)) - h) / e;
  float fine = fbm(p * 9.), tree = fbm(p * 26.), steep = length(s); vec3 n = normalize(vec3(-s * .85, 1.)); float sun = clamp(dot(n, normalize(vec3(-.6, .62, .62))), 0., 1.);
  vec3 sea = mix(vec3(.008, .048, .105), vec3(.03, .27, .32), smoothstep(-.20, -.005, h)); sea += .02 * wave(p * 14.) ; sea = mix(sea, vec3(.50, .62, .60), smoothstep(-.018, -.002, h) * smoothstep(.4, .65, fine) * .7);
  vec3 land = mix(vec3(.052, .115, .030), vec3(.135, .20, .052), smoothstep(.3, .7, fine)); land *= .62 + .76 * tree;
  land = mix(vec3(.46, .39, .25), land, smoothstep(.008, .035, h + (fine - .5) * .02));
  land = mix(land, vec3(.235, .20, .165) * (.6 + .8 * fine), smoothstep(.36, .56, h + steep * .12 + (fine - .5) * .22));
  land = mix(land, vec3(.86, .90, .96), smoothstep(.66, .80, h - steep * .05 + (fine - .5) * .26));
  land *= .20 + 1.22 * sun;
  vec3 col = mix(sea, land, smoothstep(-.002, .004, h)); float c = smoothstep(.54, .90, fbm(p * vec2(.75, 1.) + 50. + (fbm(p * 1.4) - .5) * .9));
  col = mix(col, vec3(.80, .85, .92), c * .34);
  gl_FragColor = vec4(pow(1. - exp(-col * 1.7), vec3(.86)) + DITHER, 1.);
}`;
  /* ===== frames that are not straight. Same drawing, see-through where there is no frame ===== */
  const F_LAVA = `
uniform vec2 box; uniform float glow;
/* distance to the middle line of the frame, a rounded rectangle; minus = inside */
float band(vec2 p) { const float r = .17; vec2 q = abs(p) - box + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
#define PLACE vec2 p = (gl_FragCoord.xy - size * .5) / unit; float px = 1. / unit; if (abs(band(p)) > .30) { gl_FragColor = vec4(0); return; }
const vec3 SUN = vec3(-.48, .62, .62);

/* rough stone in loose plates. x = height, y = place across the frame (1 = the edge), z = distance to a crack, w = one number per plate */
vec4 stone(vec2 p) {
  vec2 w = vec2(fbm(p * 2.3 + seed), fbm(p * 2.3 + seed + 9.)) - .5; vec2 g = (p + w * .16) / .150, i = floor(g), f = g - i;
  float a = 9., b = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y); vec3 r = h3(i + o + seed); float d = length(o + .12 + r.xy * .76 - f); if (d < a) { b = a; a = d; id = r.z; } else if (d < b) b = d; }
  float crack = (b - a) * .5, e = band(p) + (fbm(p * 1.7 + 30. + seed) - .5) * .05, wide = .118 + (fbm(p * 5.5 + seed + 4.) - .5) * .11 + (id - .5) * .045;
  float t = abs(e) / wide, fine = fbm(p * 13. + seed), grit = noise(p * 95.);
  float h = sqrt(max(1. - t * t, 0.)) * .085 + id * .030 + fine * .050 + ridge(p * 6. + id * 7.) * .020 + grit * .0022 - .040 * exp(-crack * crack * 260.);
  return vec4(h, t, crack, id); }

void main() { PLACE
  const float e = .0045; vec4 s = stone(p); if (s.y > 1.1) { gl_FragColor = vec4(0); return; }
  vec3 n = normalize(vec3(s.x - stone(p + vec2(e, 0)).x, s.x - stone(p + vec2(0, e)).x, e * 1.15)); float a = smoothstep(1., 1. - px * 14., s.y);
  float heat = smoothstep(.40, .66, fbm(p * 1.25 + seed + 60.)), hot = heat * (exp(-s.z * 26.) * .85 + exp(-s.z * s.z * 2600.) * 1.3) * smoothstep(1.02, .72, s.y);
  if (glow > .5) { vec3 g = vec3(1., .30, .05) * hot * 1.1 + vec3(1., .62, .22) * hot * hot * .5; g = min(g * a, 1.); gl_FragColor = vec4(g, max(g.r, max(g.g, g.b))); return; }
  float l = max(dot(n, normalize(SUN)), 0.), spec = pow(max(dot(n, normalize(SUN + vec3(0, 0, 1))), 0.), 26.);
  vec3 c = mix(vec3(.050, .044, .046), vec3(.115, .096, .092), s.w) * (.35 + 2.0 * l) + vec3(.62, .58, .58) * spec * .24; c *= smoothstep(.0, .075, s.z) * .72 + .28; c += vec3(.55, .13, .02) * heat * .10 * exp(-s.z * 9.);
  c *= .55 + .45 * smoothstep(1., .55, s.y); gl_FragColor = vec4(pow(c, vec3(.82)) * a, a); }`;
  const F_MOSS = `
uniform vec2 box; uniform float glow;
/* distance to the middle line of the frame, a rounded rectangle; minus = inside */
float band(vec2 p) { const float r = .17; vec2 q = abs(p) - box + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
#define PLACE vec2 p = (gl_FragCoord.xy - size * .5) / unit; float px = 1. / unit; if (abs(band(p)) > .30) { gl_FragColor = vec4(0); return; }
const vec3 SUN = vec3(-.48, .62, .62);

/* rough stone in loose plates. x = height, y = place across the frame (1 = the edge), z = distance to a crack, w = one number per plate */
vec4 stone(vec2 p) {
  vec2 w = vec2(fbm(p * 2.3 + seed), fbm(p * 2.3 + seed + 9.)) - .5; vec2 g = (p + w * .16) / .150, i = floor(g), f = g - i;
  float a = 9., b = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y); vec3 r = h3(i + o + seed); float d = length(o + .12 + r.xy * .76 - f); if (d < a) { b = a; a = d; id = r.z; } else if (d < b) b = d; }
  float crack = (b - a) * .5, e = band(p) + (fbm(p * 1.7 + 30. + seed) - .5) * .05, wide = .118 + (fbm(p * 5.5 + seed + 4.) - .5) * .11 + (id - .5) * .045;
  float t = abs(e) / wide, fine = fbm(p * 13. + seed), grit = noise(p * 95.);
  float h = sqrt(max(1. - t * t, 0.)) * .085 + id * .030 + fine * .050 + ridge(p * 6. + id * 7.) * .020 + grit * .0022 - .040 * exp(-crack * crack * 260.);
  return vec4(h, t, crack, id); }

void main() { PLACE
  const float e = .0045; vec4 s = stone(p); if (s.y > 1.1) { gl_FragColor = vec4(0); return; }
  vec3 n = normalize(vec3(s.x - stone(p + vec2(e, 0)).x, s.x - stone(p + vec2(0, e)).x, e * 1.25)); float a = smoothstep(1., 1. - px * 14., s.y);
  float l = max(dot(n, normalize(SUN)), 0.), tuft = noise(p * 62.) * .6 + noise(p * 130.) * .4;
  vec3 c = mix(vec3(.17, .165, .155), vec3(.33, .31, .28), s.w) * (.72 + .56 * fbm(p * 19.)) * (.26 + 1.35 * l); c *= smoothstep(.0, .09, s.z) * .78 + .22;
  float moss = smoothstep(.42, .60, fbm(p * 2.6 + seed + 80.) + n.y * .15 + (.10 - min(s.z, .12)) * .7 + (tuft - .5) * .16);
  vec3 m = mix(vec3(.050, .115, .018), vec3(.27, .40, .07), tuft * tuft * 1.1 + .12) * (.45 + .95 * l); c = mix(c, m, moss);
  c *= .55 + .45 * smoothstep(1., .5, s.y); gl_FragColor = vec4(pow(c, vec3(.88)) * a, a); }`;
  const F_WATER = `
uniform vec2 box; uniform float glow;
/* distance to the middle line of the frame, a rounded rectangle; minus = inside */
float band(vec2 p) { const float r = .17; vec2 q = abs(p) - box + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
#define PLACE vec2 p = (gl_FragCoord.xy - size * .5) / unit; float px = 1. / unit; if (abs(band(p)) > .30) { gl_FragColor = vec4(0); return; }
const vec3 SUN = vec3(-.48, .62, .62);

uniform sampler2D back; uniform vec2 mat; uniform float has;
/* a band of clear water: the inside of the case is seen through it, bent; thin bright bevels like the gloss in the game */
float body(vec2 p) { float e = band(p) + (noise(p * 1.35 + seed) - .5) * .060 + (noise(p * 3.4 + seed + 8.) - .5) * .034; float wide = .112 + (noise(p * 2.1 + seed + 3.) - .5) * .075; return abs(e) / wide; }
float swell(float t) { t = clamp(t, 0., 1.); return pow(1. - pow(t, 2.6), .5) * .105; }
void main() { PLACE
  const float e = .003; float t = body(p); if (t > 1.05) { gl_FragColor = vec4(0); return; }
  float h = swell(t), a = smoothstep(1., 1. - px * 12., t); vec2 rip = vec2(wave(p * 5. + 3.), wave(p * 5. + 13.)) * .10;
  vec3 n = normalize(vec3((h - swell(body(p + vec2(e, 0)))) + rip.x * e, (h - swell(body(p + vec2(0, e)))) + rip.y * e, e * 1.1));
  vec2 at = (p + n.xy * .20) / mat * .5 + .5; vec3 b = has > .5 ? texture2D(back, at).rgb : mix(vec3(.02, .10, .17), vec3(.05, .24, .34), .5 + n.y * .5);
  float rim = pow(1. - n.z, 1.6), up = dot(n, normalize(SUN)), key = pow(max(dot(n, normalize(SUN + vec3(0, 0, .9))), 0.), 70.), low = pow(max(dot(n, normalize(vec3(.5, -.66, .75))), 0.), 18.);
  vec3 c = b * (.92 + .5 * h / .105) + vec3(.03, .085, .11); c = mix(c, vec3(.55, .82, .93), rim * .34 * smoothstep(-.3, .8, up)); c += vec3(.95, 1., 1.) * key * .85 + vec3(.35, .80, .90) * low * .34;
  c += vec3(1.) * smoothstep(.80, .90, t) * smoothstep(1., .93, t) * smoothstep(-.1, .7, up) * .38; c *= 1. - .34 * smoothstep(.72, 1., t) * smoothstep(.2, -.5, up);
  /* our gloss: a sheet of white light over the top half of the water, a hard thin edge, a second line just inside it */
  c += vec3(.85, .97, 1.) * .15 * smoothstep(.02, -.01, t - .62) * smoothstep(-.02, .05, dot(n.xy, SUN.xy));
  c += vec3(.90, .98, 1.) * (exp(-pow((t - .945) / .030, 2.)) * (.20 + .62 * smoothstep(-.35, .75, up)) + exp(-pow((t - .74) / .035, 2.)) * .26 * smoothstep(.25, .85, up));
  float see = mix(.80, 1., max(rim, key)); gl_FragColor = vec4(min(c, 1.) * a * see, a * see); }`;
  const F_CLOUD = `
uniform vec2 box; uniform float glow;
/* distance to the middle line of the frame, a rounded rectangle; minus = inside */
float band(vec2 p) { const float r = .17; vec2 q = abs(p) - box + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
#define PLACE vec2 p = (gl_FragCoord.xy - size * .5) / unit; float px = 1. / unit; if (abs(band(p)) > .30) { gl_FragColor = vec4(0); return; }
const vec3 SUN = vec3(-.48, .62, .62);
float h31(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float noise3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0, 1);
  return mix(mix(mix(h31(i), h31(i + e.yxx), f.x), mix(h31(i + e.xyx), h31(i + e.yyx), f.x), f.y),
             mix(mix(h31(i + e.xxy), h31(i + e.yxy), f.x), mix(h31(i + e.xyy), h31(i + e.yyy), f.x), f.y), f.z); }
/* a heap of round balls: 1 = the middle of a ball, low = the crease between two */
float balls(vec3 p) { vec3 i = floor(p - .5); float m = 1.;
  for (int k = 0; k < 8; k++) { vec3 c = i + vec3(mod(float(k), 2.), mod(floor(float(k) * .5), 2.), floor(float(k) * .25));
    float a = h31(c), b = fract(a * 57.31), g = fract(a * 911.7); vec3 d = p - c - .5 - (vec3(a, b, g) - .5) * .62; m = min(m, dot(d, d)); }
  return 1. - m; }
const mat3 R3 = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);

/* a long cloud that runs round the case, thick and thin */
float fat; float line;
float body(vec3 p, int n) { float s = (.128 + fat - length(vec2(band(p.xy) * 1.0 + line, p.z)));  if (s < -.10) return s;
  float a = .5, k = 0.; vec3 q = p * 4.3 + seed * 5.; q += .12 * sin(q.yzx * 2.1); for (int i = 0; i < 5; i++) { if (i >= n) break; k += a * (i < 4 ? balls(q) * 1.35 - .30 : noise3(q)); q = R3 * q * 2.17 + 7.3; a *= .47; } return s + (k - .56) * .24; }
void main() { PLACE
  fat = (noise(p * 1.9 + seed) - .5) * .070; line = (noise(p * 1.3 + 40.) - .5) * .03 - .006; vec3 L = normalize(vec3(-.55, .70, .42)), sum = vec3(0); float through = 1., z = .24 + .012 * h1(gl_FragCoord.xy);
  for (int i = 0; i < 44; i++) { if (z < -.2 || through < .04) break; vec3 q = vec3(p, z); float f = body(q, 5);
    if (f > 0.) { float st = .0085, dens = min(f * 16., 1.) * 85., shade = 0., near = 0.; for (int k = 1; k <= 3; k++) { float t = .014 * float(k * k); float o = body(q + L * t, 4); if (k < 3) near += (f - o) / t * .5; shade += clamp(o * 26., 0., 1.) * (.25 * float(k)); }
      float lit = exp(-shade * 1.9), face = smoothstep(-1.1, 1.1, near), a = 1. - exp(-dens * st); vec3 c = vec3(.92, .72, .43) * lit * (.50 + .56 * face) + mix(vec3(.20, .27, .46), vec3(.30, .40, .62), face);
      sum += through * a * c; through *= 1. - a; z -= st; } else z -= clamp(-f * .55, .006, .05); }
  float a = 1. - through; gl_FragColor = vec4(pow(min(sum / max(a, .001), 1.), vec3(.95)) * .92 * a, a); }`;
  const F_RING = `
uniform vec2 box; uniform float glow;
/* distance to the middle line of the frame, a rounded rectangle; minus = inside */
float band(vec2 p) { const float r = .17; vec2 q = abs(p) - box + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
#define PLACE vec2 p = (gl_FragCoord.xy - size * .5) / unit; float px = 1. / unit; if (abs(band(p)) > .30) { gl_FragColor = vec4(0); return; }
const vec3 SUN = vec3(-.48, .62, .62);
/* how far along the frame, all the way round */
vec2 along(vec2 p) { const float r = .17; vec2 m = box - r, a = abs(p), q = a - m; float c = r * 1.5708, s = q.y <= 0. && q.x >= q.y ? min(a.y, m.y) : (q.x > 0. ? m.y + atan(max(q.y, 0.), q.x) * r : m.y + c + (m.x - a.x)); if (q.x <= 0. && q.y <= 0. && q.y > q.x) s = m.y + c + (m.x - a.x);
  float Q = m.x + m.y + c; if (p.x < 0. && p.y >= 0.) s = 2. * Q - s; else if (p.x < 0.) s = 2. * Q + s; else if (p.y < 0.) s = 4. * Q - s; return vec2(s, 4. * Q); }

/* one sheet of dust: fine strands that lie close together here and further apart there. x = how much, y = its colour */
vec2 strands(vec2 p, float d, float turn, float k) {
  float sway = (noise(p * 1.15 + seed + k * 31.) - .5) * .115 + (noise(p * 2.7 + seed + k * 17.) - .5) * .050 + sin(turn * (3. + k) + k * 2.) * .010;
  float wide = .125 * (.62 + .75 * noise(p * 1.5 + k * 23. + 4.)), t = (d - sway) / wide; if (abs(t) > 1.) return vec2(0);
  float r = t * (1. + .25 * sin(turn * 2. + k)) + (noise(p * 5. + k * 9.) - .5) * .10, fine = noise(vec2(r * 9. + k * 40., 3.)) * .45 + noise(vec2(r * 24., 7. + k)) * .33 + noise(vec2(r * 55., 11.)) * .22;
  float a = (.18 + .95 * smoothstep(.25, .78, fine)) * pow(max(1. - t * t, 0.), .8);
  /* whole stretches thin out until you see the dark through them */
  a *= mix(.10, 1.12, smoothstep(.30, .62, fbm(p * 1.05 + seed + k * 51.))) * (.55 + .75 * smoothstep(.2, .8, noise(vec2(cos(turn), sin(turn)) * 7. + vec2(r * .8, r * 1.6 + k * 5.))));
  return vec2(a, noise(vec2(r * 3. + k * 7., 40.))); }
/* billows of gas: noise that is bent by noise, twice */
float gas(vec2 p, out vec2 w) { vec2 a = vec2(fbm(p + seed), fbm(p + seed + 5.2)); w = vec2(fbm(p + 1.5 * a + 1.7), fbm(p + 1.5 * a + 8.3)); return fbm(p + 1.7 * w); }
void main() { PLACE
  vec2 s = along(p); float turn = 6.2832 * s.x / s.y, d = band(p); vec2 w; float g = gas(p * 1.9, w), g2 = gas(p * 1.9 + vec2(-.05, .05), w);
  /* no straight edge anywhere: the middle wanders, it swells and shrinks, and it dissolves into the dark, softer on the outside */
  float mid = d - (noise(p * 1.1 + seed) - .5) * .13 - (noise(p * 2.9 + seed + 3.) - .5) * .06, big = .55 + .95 * noise(p * .95 + 40. + seed), wide = (mid > 0. ? .175 : .120) * big;
  float body = exp(-pow(abs(mid) / wide, 1.7) * 1.15) * smoothstep(.30, .22, abs(d)), here = mix(.16, 1., smoothstep(.32, .62, fbm(p * .95 + seed + 51.)));
  float den = smoothstep(.06, .92, body * (.30 + 1.15 * g) - (1. - body) * (.60 - g) * .55) * here;
  float edge = clamp((g - g2) * 5. + .5, 0., 1.), lit = mix(.75, 1.2, .5 + .5 * sin(turn + 2.5));
  vec3 blue = vec3(.14, .19, .48), plum = vec3(.34, .19, .50), pink = vec3(.86, .50, .60), pale = vec3(.62, .72, 1.);
  vec3 c = mix(blue, plum, smoothstep(.34, .62, w.x)); c = mix(c, pink, smoothstep(.48, .74, w.y) * .55); c = mix(c, pale, smoothstep(.52, .84, g) * .40); c *= (.25 + 1.5 * g * g) * (.55 + 1.0 * edge) * lit * 1.5;
  c += vec3(1., .74, .66) * pow(smoothstep(.40, .75, g * body), 2.) * .40; c = 1. - exp(-c * .82); float a = clamp(den * 1.06, 0., .96); vec4 o = vec4(c * a, a * .93);
  /* a few long wisps of dust run through the cloud */
  vec2 q = p + (w - .5) * .16; for (int k = 0; k < 2; k++) { vec2 v = strands(q, d, turn, float(k)); float b = clamp(v.x * (.45 + .5 * den), 0., 1.) * .48; vec3 t = mix(vec3(.55, .66, 1.), vec3(1., .82, .86), v.y); o = vec4(t * lit * b * .85, b * .55) + o * (1. - b * .45); }
  /* stars, in the cloud and around it */
  vec3 ice = vec3(.62, .72, 1.), cream = vec3(1., .92, .86); float near = exp(-max(abs(mid) - .06, 0.) * 15.) * (.25 + .75 * here);
  for (int k = 0; k < 2; k++) { float z = k == 0 ? 30. : 62.; vec2 i = floor(p * z), f = fract(p * z); vec3 h = h3(i + float(k) * 50.); if (h.z < near * .20) { float r = length(f - .25 - h.xy * .5), m = exp(-r * r * 60.) * (.35 + .65 * h.x); o += vec4(mix(ice, cream, h.y) * m, m * .7); } }
  gl_FragColor = vec4(min(o.rgb, min(o.a, 1.)), min(o.a, 1.)); }`;
  const WORLD = `
uniform vec2 box;
float land(vec2 m) { return box.x > 1.5 ? noise(vec2(m.y * 5. + fbm(m * 2.) * 1.6, 3.)) * .8 + fbm(m * 5.) * .2 : ridge(m) * .5 + fbm(m * 3.) * .5; }
void main() { vec2 d = (gl_FragCoord.xy - size * .5) / (size.x * .46); float q = dot(d, d); if (q > 1.1) { gl_FragColor = vec4(0); return; } float a = smoothstep(1., 1. - 4.4 / size.x, sqrt(q)); vec3 n = vec3(d, sqrt(max(1. - q, 0.)));
  vec2 m = d * (box.x > 1.5 ? 1.1 : 1.5) / (.55 + .45 * n.z) + box.x * 5. + 3.; float e = .02, h = land(m), rough = box.x > 1.5 ? 1.2 : 9.; vec3 b = normalize(n + vec3(h - land(m + vec2(e, 0)), h - land(m + vec2(0, e)), 0) * rough);
  vec3 tint = box.x < .5 ? vec3(.86, .80, .78) : (box.x < 1.5 ? vec3(.52, .68, 1.) : mix(vec3(.86, .46, .30), vec3(1., .82, .62), smoothstep(.3, .7, h)));
  float l = smoothstep(-.05, .95, dot(b, normalize(vec3(-.62, .62, .42)))); vec3 k = tint * (.55 + .7 * h) * (l * 1.5 + .03) + vec3(.35, .45, .9) * pow(1. - n.z, 3.) * .30 * smoothstep(-.4, .6, dot(n.xy, vec2(-.7, .7)));
  gl_FragColor = vec4(min(k, 1.) * a, a); }`;
  const F_VINE = `
uniform vec2 box; uniform float glow;
/* distance to the middle line of the frame, a rounded rectangle; minus = inside */
float band(vec2 p) { const float r = .17; vec2 q = abs(p) - box + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
#define PLACE vec2 p = (gl_FragCoord.xy - size * .5) / unit; float px = 1. / unit; if (abs(band(p)) > .30) { gl_FragColor = vec4(0); return; }
const vec3 SUN = vec3(-.48, .62, .62);

/* how far along the frame, all the way round */
vec2 along(vec2 p) { const float r = .17; vec2 m = box - r, a = abs(p), q = a - m; float c = r * 1.5708, s = q.y <= 0. && q.x >= q.y ? min(a.y, m.y) : (q.x > 0. ? m.y + atan(max(q.y, 0.), q.x) * r : m.y + c + (m.x - a.x)); if (q.x <= 0. && q.y <= 0. && q.y > q.x) s = m.y + c + (m.x - a.x);
  float Q = m.x + m.y + c; if (p.x < 0. && p.y >= 0.) s = 2. * Q - s; else if (p.x < 0.) s = 2. * Q + s; else if (p.y < 0.) s = 4. * Q - s; return vec2(s, 4. * Q); }
void main() { PLACE
  vec2 s = along(p); float d = band(p) + (noise(p * 1.6 + seed) - .5) * .045, top = -9.; vec4 best = vec4(0); float turn = 6.2832 * s.x / s.y;
  for (int k = 0; k < 5; k++) { float f = float(k), many = floor(s.y / (.95 + .23 * f)), ph = turn * many + f * 2.4 + seed; float off = sin(ph) * (.052 + .010 * f) + sin(turn * (many * 2. + 3.) + f * 5.) * .014, z = cos(ph) * .05 - f * .004;
    float r = (k < 2 ? .044 : (k == 2 ? .030 : .015)) * (.86 + .34 * noise(p * 4.5 + f * 9.)), t = (d - off) / r; t += (fbm(p * 14. + f * 3.) - .5) * .28; float cover = smoothstep(1., 1. - px * 1.4 / r, abs(t)); if (cover <= .01) continue;
    float hh = z + sqrt(max(1. - t * t, 0.)) * r; if (hh < top) { best.rgb *= mix(1., .72, smoothstep(.05, .0, top - hh)); continue; }
    vec2 out2 = normalize(vec2(band(p + vec2(.004, 0)) - band(p - vec2(.004, 0)), band(p + vec2(0, .004)) - band(p - vec2(0, .004))) + 1e-5);
    float groove = ridge(vec2(s.x * 3.2 + f * 11., t * 1.7 + f * 4. + sin(s.x * 5. + f) * .3)), nick = noise(vec2(s.x * 34., t * 5. + f * 3.));
    vec3 n = normalize(vec3(out2 * t, sqrt(max(1. - t * t, .02)) * .9)); float l = max(dot(n, normalize(SUN)), 0.);
    vec3 bark = k < 3 ? mix(vec3(.085, .050, .028), vec3(.36, .235, .135), groove * .75 + nick * .25) : mix(vec3(.075, .13, .03), vec3(.22, .31, .09), nick);
    best = vec4(bark * (.26 + 1.45 * l) * (.62 + .38 * smoothstep(1., .55, abs(t))), max(cover, best.a)); top = hh; }
  gl_FragColor = vec4(pow(best.rgb, vec3(.88)) * best.a, best.a); }`;
  const LEAF = `
/* one leaf, stem at the bottom, tip at the top */
void main() { vec2 p = gl_FragCoord.xy / size * 2. - 1.; float y = (p.y + .94) / 1.88, bend = .10 * sin(seed * 9.); p.x -= bend * (y - .5) * (y - .5) * 4. - bend * .5; float px = 2. / size.x;
  float wide = .56 * pow(max(sin(3.1416 * pow(clamp(y, 0., 1.), .72)), 0.), .85) * (1. - .22 * y) + .010 * sin(y * 60.) * step(.1, y); float t = abs(p.x) / max(wide, .001); float a = y > 0. && y < 1. ? smoothstep(1., 1. - px * 2.2 / max(wide, .02), t) : 0.; float stem = smoothstep(.034, .012, abs(p.x)) * step(-1., p.y) * step(y, .5);
  float side = sign(p.x), rib = abs(fract((y * 1.05 - abs(p.x) * .62) * 7.) - .5), vein = smoothstep(.10, .0, rib) * .5 + smoothstep(.035, .0, abs(p.x)) * .9; float hue = fract(seed * 1.7);
  vec3 c = mix(vec3(.060, .155, .028), vec3(.225, .40, .060), hue * .7 + .3 * noise(p * 4. + seed)); if (hue > .84) c = mix(c, vec3(.47, .40, .08), .55);
  c *= .74 + .30 * side * (side < 0. ? -1. : -.75) + .36 * (.5 - rib) + .22 * y; c += vec3(.16, .22, .08) * vein; c += vec3(.35, .42, .28) * pow(max(1. - abs(t - .5) * 2.4, 0.), 3.) * (side < 0. ? .30 : .06);
  a = max(a, stem); gl_FragColor = vec4(pow(c, vec3(.9)) * a, a); }`;
  const LOOKS = {
    galaxy: { frag: SPACE, seed: 4.2, amount: .42, band: 0, deep: [.006, .010, .030], colA: [.05, .10, .30], colB: [.16, .09, .30], hot: [.30, .30, .55], disc: { seed: 7, inclinationDeg: 46, turn: 1.02, x: .665, y: .345, size: 4.7, light: .92 } },
    nebula: { frag: SPACE, seed: 11.6, amount: .78, band: 0, deep: [.010, .008, .032], colA: [.12, .14, .62], colB: [.62, .10, .42], hot: [1., .56, .44] },
    milky: { frag: SPACE, seed: 23.4, amount: 1.5, band: 1, deep: [.005, .009, .024], colA: [.13, .20, .42], colB: [.44, .30, .34], hot: [.95, .74, .52] },
    water: { frag: WATER, seed: 8.2, bend: .066 },
    fire: { frag: FIRE, seed: 2.1 },
    air: { frag: AIR, seed: 17.2 },
    grass: { frag: GRASS, seed: 1.9 },
    land: { frag: LAND, seed: 8.4 },
    world: { frag: WORLD, seed: 6.1 }, 'f-ring': { frag: F_RING, seed: 6.1 }, 'f-lava': { frag: F_LAVA, seed: 3.7 }, 'f-moss': { frag: F_MOSS, seed: 12.4 }, 'f-water': { frag: F_WATER, seed: 5.2 }, 'f-cloud': { frag: F_CLOUD, seed: 2.6 }, 'f-vine': { frag: F_VINE, seed: 1.3 },
    leaf: { frag: LEAF, seed: 0 },
  };
  let gl, cosmos; const made = new Map();
  const program = (vert, frag) => {
    if (made.has(frag)) return made.get(frag);
    const pr = gl.createProgram();
    [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]].forEach(([t, code]) => { const x = gl.createShader(t); gl.shaderSource(x, code); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); });
    gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); made.set(frag, pr); return pr;
  };
  const use = (pr, L, w, h, unit) => {
    gl.useProgram(pr); const at = (n) => gl.getUniformLocation(pr, n);
    gl.uniform2f(at('size'), w, h); gl.uniform1f(at('unit'), unit);
    ['box', 'mat'].forEach((k) => k in L && gl.uniform2fv(at(k), L[k])); gl.uniform1f(at('has'), L.back ? 1 : 0); gl.uniform1f(at('glow'), L.glow || 0);
    ['seed', 'amount', 'band', 'bend'].forEach((k) => k in L && gl.uniform1f(at(k), L[k])); ['deep', 'colA', 'colB', 'hot'].forEach((k) => k in L && gl.uniform3fv(at(k), L[k]));
    return at;
  };
  const start = () => {
    gl = document.createElement('canvas').getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }); if (!gl) return false;
    gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return true;
  };
  /* the web of light on the bottom of the water, into its own texture */
  const caustics = (L, w, h, unit) => {
    const tex = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 5, gl.RGBA16F, w, h);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
      const small = w < 300, cx = small ? 130 : Math.min(640, Math.round(w / 2)), cy = Math.round(cx * (h / unit + 1.6) / (w / unit + 1.6));
      const at = use(program(LIGHT_V.replace('NOISE_HERE', NOISE.trim()), LIGHT_F), L, w, h, unit); gl.uniform2f(at('cells'), cx, cy);
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disableVertexAttribArray(0);
      /* six times, each a hair different: soft edges, and a breath of colour in the lines */
      [[-.4, -.1, .97, .27, .15, .08], [.1, -.4, .982, .22, .165, .12], [.3, .3, .994, .17, .17, .16], [-.3, .2, 1.006, .14, .17, .18], [.4, -.1, 1.018, .11, .17, .22], [0, .4, 1.03, .09, .175, .24]].forEach(([x, y, b, r, g, bl]) => {
        gl.uniform2f(at('nudge'), x, y); gl.uniform1f(at('bend'), L.bend * b); gl.uniform3f(at('tint'), r, g, bl); gl.drawArrays(gl.TRIANGLES, 0, cx * cy * 6); });
      gl.enableVertexAttribArray(0); gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.generateMipmap(gl.TEXTURE_2D); return tex;
  };
  /* what lies behind clear water */
  const behind = (c) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return t; };
  /* canvas: where it goes. w, h: real screen pixels. unit: the width of one slab in those pixels */
  const paint = (canvas, look, w, h, unit, more = {}) => {
    if (!gl && !start()) return;
    const L = { ...LOOKS[look], ...more }, c = gl.canvas; c.width = w; c.height = h; const tex = L.frag === WATER && caustics(L, w, h, unit);
    use(program('attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }', NOISE + L.frag), L, w, h, unit); gl.viewport(0, 0, w, h);
    const through = L.back && behind(L.back);
    /* in strips, so a slow phone never blocks on one long drawing */
    gl.enable(gl.SCISSOR_TEST); for (let y = 0; y < h; y += 160) { gl.scissor(0, y, w, 160); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); } gl.disable(gl.SCISSOR_TEST);
    if (tex) gl.deleteTexture(tex); if (through) gl.deleteTexture(through);
    canvas.width = w; canvas.height = h; const x = canvas.getContext('2d'); x.drawImage(c, 0, 0);
    if (!L.disc) return;
    const d = L.disc, s = Math.round(d.size * unit); cosmos = cosmos || new Cosmos.CelestialGenerator();
    const g = cosmos.render({ type: Cosmos.CelestialType.Galaxy, seed: d.seed, resolution: Math.min(2400, s), config: { inclinationDeg: d.inclinationDeg } }, 0);
    /* Cosmos leaves the heart one flat colour: let it fall off from white-gold to dusk */
    const t = document.createElement('canvas'); t.width = t.height = s; const y = t.getContext('2d'); y.drawImage(g, 0, 0, s, s);
    const f = y.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * .17);
    [[0, 'rgba(255,246,226,1)'], [.1, 'rgba(255,226,180,1)'], [.25, 'rgba(214,150,112,.96)'], [.45, 'rgba(124,78,104,.9)'], [.66, 'rgba(62,48,104,.72)'], [1, 'rgba(40,40,100,0)']].forEach(([p, c]) => f.addColorStop(p, c));
    y.globalCompositeOperation = 'source-atop'; y.fillStyle = f; y.fillRect(0, 0, s, s);
    x.globalCompositeOperation = 'screen'; x.globalAlpha = d.light; x.translate(w * d.x, h * d.y); x.rotate(d.turn); x.drawImage(t, -s / 2, -s / 2, s, s); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  };
  return { paint };
})();
