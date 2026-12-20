/* Bench v2: the one-time population recount (Gandalf, 20 Dec 2026). Counts every slab that exists now (tools/count-pop-plan.cjs)
   and writes market/pop { cards, upTo } past the rules, with your own `firebase login` like tools/renumber-slabs.cjs.
   From then on the game keeps the tally itself (js/market/pop.js). Safe to run again any time to put the numbers right:
   it replaces the whole tally with a fresh count. Reads: every player, the shelf, the listings, the profiles (a few hundred, once).

     node tools/count-pop.cjs          dry run: reads, says what it would write, writes nothing
     node tools/count-pop.cjs --yes    writes it (refused if a slab was counted by the game meanwhile: just run it again)

   With FIRESTORE_EMULATOR_HOST set it works on the emulator (the tests). */
'use strict';
const { read, emulator, fields, int, ROOT, PROJECT, EMULATOR } = require('./renumber-slabs.cjs');
const { connect } = require('./firestore-backup.cjs');
const { count } = require('./count-pop-plan.cjs');

const typed = (v) => (typeof v === 'number' ? int(v) : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typed(x)])) } });

async function main(yes) {
  const api = EMULATOR ? emulator() : await connect();
  // the tally first: if the game adds to it while this counts, the write below is refused
  const had = (await api.post(`${ROOT}:batchGet`, { documents: [`${ROOT}/market/pop`] })).body[0].found || null;
  const { db } = await read(api);
  const { doc, report } = count(db);
  console.log(`Project ${PROJECT}${EMULATOR ? ' (emulator)' : ''}`);
  console.log(`Slabs counted: ${report.slabs} (${Object.entries(report.byPlace).map(([k, v]) => `${v} ${k}`).join(', ') || 'none'}), ${report.cards} cards, up to cert ${doc.upTo}`);
  if (had) console.log(`The tally now holds ${Object.keys(fields(had.fields).cards || {}).length} cards; this replaces it.`);
  if (!yes) return console.log('Dry run: nothing changed. Add --yes to write it.');
  await api.post(`${ROOT}:commit`, { writes: [{ update: { name: `${ROOT}/market/pop`, fields: { cards: typed(doc.cards), upTo: int(doc.upTo) } },
    currentDocument: had ? { updateTime: had.updateTime } : { exists: false } }] });
  console.log('Done: market/pop written.');
}

main(process.argv.includes('--yes')).catch((e) => { console.error(e.message || e); process.exit(1); });
