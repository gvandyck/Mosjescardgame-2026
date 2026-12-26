// Playmat art (Gandalf, 22 Dec 2026): the cutter's crop maths, the ready list, and matReady(id) in js/app/pics.js.
// matReady must be true only for a mat whose <id>.webp is really in assets/mat-art/, and the list in pics.js must match the folder.
import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';
import { readFileSync, readdirSync, existsSync, mkdtempSync, writeFileSync, rmSync } from 'fs';
import { resolve, join } from 'path';
import { tmpdir } from 'os';
import vm from 'vm';

const require = createRequire(__filename);
const tool = require('../../prototypes/bench-v2/tools/make-mat-art.cjs');
const ART = resolve(__dirname, '../../assets/mat-art');
const PICS = resolve(__dirname, '../../prototypes/bench-v2/js/app/pics.js');

/* pics.js run in a sandbox with a fake shop: every id is a mat. */
function loadPics() {
  const document = { addEventListener() {}, querySelectorAll: () => [], baseURI: 'http://localhost/' };
  const sandbox: any = { document, MosjesFlexShop: { item: (id: string) => ({ id, kind: 'mat' }) }, UI: { ART_BASE: '../../' } };
  sandbox.window = sandbox;
  vm.runInNewContext(readFileSync(PICS, 'utf8'), sandbox);
  return sandbox.MosjesPics;
}

describe('planCrop', () => {
  it('cuts a full-width strip around the middle height (928 x 1312, middle 0.40)', () => {
    const c = tool.planCrop(928, 1312, { middle: 0.4 });
    expect(c).toEqual({ sx: 0, sy: 390, sw: 928, sh: 270, big: false });
  });

  it('keeps the strip inside the picture at the top and bottom', () => {
    expect(tool.planCrop(928, 1312, { middle: 0 }).sy).toBe(0);
    expect(tool.planCrop(928, 1312, { middle: 1 }).sy).toBe(1312 - 270);
  });

  it('gives the 2x version only when the crop is at least 2800 px wide', () => {
    expect(tool.planCrop(5600, 2000, { middle: 0.5 }).big).toBe(true);
    expect(tool.planCrop(2800, 800, { middle: 0.5 }).big).toBe(false);
    // a 7:2 Midjourney picture of 2800 x 800 is cut to 2745 x 800: not wide enough for 2x
    expect(tool.planCrop(2800, 800, { middle: 0.5 })).toEqual({ sx: 27, sy: 0, sw: 2745, sh: 800, big: false });
  });

  it('uses only the given part of the width (Bank Chilling: 13.5% to 86%)', () => {
    const c = tool.planCrop(512, 768, { middle: 0.55, x0: 0.135, x1: 0.86 });
    expect(c.sx).toBe(69);
    expect(c.sw).toBe(371);
    expect(c.sh).toBe(108);
    expect(c.sx + c.sw).toBeLessThanOrEqual(Math.round(0.86 * 512));
  });
});

describe('readyIds', () => {
  it('lists only the known mat ids whose webp file is there', () => {
    const dir = mkdtempSync(join(tmpdir(), 'mat-art-'));
    try {
      writeFileSync(join(dir, 'mat-daken.webp'), '');
      writeFileSync(join(dir, 'mat-roots.png'), '');   // a source, not a ready mat
      writeFileSync(join(dir, 'mat-gym-2x.webp'), ''); // the 2x file alone is not the mat
      writeFileSync(join(dir, 'not-a-mat.webp'), '');
      expect(tool.readyIds(dir)).toEqual(['mat-daken']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

/* Width and height of a webp file, from its header. */
function webpSize(file: string) {
  const b = readFileSync(file);
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (kind === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

/* Gandalf, 24 Dec 2026: Glowing Sea showed a race track, Orange Roots a neon city, Red Tree a cockpit. These mats had been
   filled with a small cut (1400 x 408) of a Place picture. Every mat has its own picture now, and the tool can't undo that. */
describe('every mat has its own picture, never a stand-in from a Place', () => {
  const files = readdirSync(ART).filter((f) => f.endsWith('.webp'));

  it.each(files)('%s is a full 2800 x 816 picture', (f) => {
    expect(webpSize(join(ART, f))).toEqual([2800, 816]);
  });

  it('the tool never cuts a mat with its own picture from a Place picture', () => {
    for (const id of ['mat-roots', 'mat-glowing-sea', 'mat-burning-sky', 'mat-snow-valley', 'mat-star-valley', 'mat-fire-swirl',
      'mat-red-tree', 'mat-lightning', 'mat-red-skyline', 'mat-dragon-waves', 'mat-leaf-dragon', 'mat-crystals', 'mat-manta-sea',
      'mat-night-wave', 'mat-overgrown-city']) {
      const m = tool.MATS.find((x: any) => x.id === id);
      expect(tool.chooseSource(m, () => false), id).toBeNull();
      expect(tool.chooseSource(m, (p: string) => p === m.own).file, id).toBe('assets/mat-art/source/' + id + '.png');
    }
  });
});

describe('matReady (js/app/pics.js)', () => {
  it('is true for every mat whose file is present and false for every other mat', () => {
    const pics = loadPics();
    for (const id of tool.MAT_IDS) {
      expect(pics.matReady(id), id).toBe(existsSync(join(ART, id + '.webp')));
    }
  });

  it('is true for all 29 reward mats and the 4 shop mats (33 files), false for anything else', () => {
    const pics = loadPics();
    const reward = ['mat-daken', 'mat-zandvoort', 'mat-punto-banco', 'mat-natuur', 'mat-keuken', 'mat-youri', 'mat-gym',
      'mat-cockpit', 'mat-silverstone', 'mat-roots', 'mat-glowing-sea', 'mat-burning-sky', 'mat-crystals', 'mat-snow-valley',
      'mat-star-valley', 'mat-fire-swirl', 'mat-red-tree', 'mat-manta-sea', 'mat-lightning', 'mat-red-skyline', 'mat-night-wave',
      'mat-dragon-waves', 'mat-leaf-dragon', 'mat-overgrown-city', 'mat-nebula', 'mat-milky-way', 'mat-galaxy', 'mat-water', 'mat-fire'];
    expect(reward).toHaveLength(29);
    for (const id of reward) expect(pics.matReady(id), id).toBe(true);
    for (const id of ['mat-arcade', 'mat-woonkamer', 'mat-podium', 'mat-bank']) expect(pics.matReady(id), id).toBe(true);
    expect(tool.readyIds(ART)).toHaveLength(33);
    expect(pics.matReady('mat-not-a-mat')).toBe(false);
    expect(pics.matReady('')).toBe(false);
  });

  it('is the list the tool writes: pics.js is up to date with the folder', () => {
    const src = readFileSync(PICS, 'utf8');
    const m = src.match(/const MAT_READY = \[([^\]]*)\];/);
    expect(m).not.toBeNull();
    const listed = (m as RegExpMatchArray)[1].split(',').map((s) => s.trim().replace(/'/g, '')).filter(Boolean);
    expect(listed).toEqual(tool.readyIds(ART));
  });

  it('draws a mat from assets/mat-art/ only when it is ready', () => {
    const pics = loadPics();
    expect(pics.art('mat-daken')).toBe('../../assets/mat-art/mat-daken.webp');
    expect(pics.art('mat-roots')).toBe('../../assets/mat-art/mat-roots.webp?v=2'); // replaced 24 Dec: past the browser's old copy
  });
});
