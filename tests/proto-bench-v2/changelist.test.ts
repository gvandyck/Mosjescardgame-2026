// Bench v2: the Changelist (Gandalf, 26 Dec 2026) is made from the commits: which ones count, and which text they get.
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { entries, parse } = require('../../prototypes/bench-v2/tools/changelist/make.cjs');
const texts = require('../../prototypes/bench-v2/tools/changelist/texts.json');

const c = (subject: string, body = '', o = {}) => ({ id: 'aaaaaaaa1111', at: '2026-12-26T01:00:00+01:00', merge: false, subject, body, ...o });
const text = (...list: unknown[]) => entries(list, { bbbbbbbb: 'From the file.', cccccccc: '' }).list.map((e: { text: string }) => e.text);

describe('changelist', () => {
  it('takes the Changelist line of any commit, also a merge', () => {
    expect(text(c('feat(bench): x', 'why\nChangelist: Tuk heals 30.\nCo-Authored-By: C'))).toEqual(['Tuk heals 30.']);
    expect(text(c('Merge branch', 'Changelist: New board.', { merge: true }))).toEqual(['New board.']);
  });
  it('none hides a commit; texts.json wins over the commit', () => {
    expect(text(c('feat(bench): x', 'Changelist: none'), c('feat(bench): y', 'Changelist: Y.', { id: 'bbbbbbbb1' }), c('fix(bench): z', '', { id: 'cccccccc1' }))).toEqual(['From the file.']);
  });
  it('without a line: feat, fix, card and revert show a tidied title and are reported; the rest is left out', () => {
    const r = entries([c('fix(bench): slabs tilt again (Gandalf, 25 Dec)'), c('test(bench): t'), c('docs(bench): d'), c('Merge x', '', { merge: true })], {});
    expect(r.list).toEqual([{ at: '2026-12-26T00:00:00.000Z', text: 'Slabs tilt again.' }]);
    expect(r.untold).toHaveLength(1);
  });
  it('newest first, and reads git log', () => {
    const log = ['a1', '2026-12-24T10:00:00Z', 'p', 'feat(bench): old', 'b\nb2'].join('\x1f') + '\x1e\n' + ['b1', '2026-12-25T10:00:00Z', 'p q', 'Merge', 'Changelist: New.'].join('\x1f') + '\x1e\n';
    const got = parse(log);
    expect(got[0]).toEqual({ id: 'a1', at: '2026-12-24T10:00:00Z', merge: false, subject: 'feat(bench): old', body: 'b\nb2' });
    expect(got[1].merge).toBe(true);
    expect(entries(got, {}).list.map((e: { text: string }) => e.text)).toEqual(['New.', 'Old.']);
  });
  it('the written texts have no commit language', () => {
    for (const [id, t] of Object.entries(texts as Record<string, string>)) {
      expect(id).toMatch(/^[0-9a-f]{8}$/);
      expect(t).not.toMatch(/bench|Playwright|css|\.js|\(Gandalf|kit #|firestore/i);
    }
  });
});
