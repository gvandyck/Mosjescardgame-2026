# Renumbers data/deck.json per set (Gandalf, 9 Dec 2026). Edit SETS, then: python3 tools/renumber-sets.py data/deck.json && node tools/make-deck-js.cjs
# Keep SETS the same as tests/proto-bench-v2/card-numbers-per-set.test.ts.
import json, re, sys
path = sys.argv[1]
src = open(path, encoding='utf8').read()
cards = {c['id']: c for c in json.loads(src)['cards']}

SETS = [
  ('The Protector', ['protector']),
  ('DJ 80/20', ['dj-8020']),
  ('Gandoe, The Cloude Wizard', ['gandoe-cloude-wizard', 'keyboard']),
  ('Gandoe, The Destroyer', ['gandoe-destroyer', 'boxing-gloves', 'de-box']),
  ('Michelle, Iron Tuk', ['michelle-iron-tuk', 'bowie-stormey']),
  ('Tuk', ['tuk-healing-spirit', 'eendjes-voeren']),
  ('Aad', ['aad-master-key']),
  ('Alyssa', ['alyssa-bulldozer', 'katten-vogels']),
  ('Binti', ['binti-sharp-tongue', 'varkenspootjes', 'tony']),
  ('Chris, The Beatmaker', ['chris-beatmaker']),
  ('Chris, Widestance', ['chris-widestance']),
  ('Cless', ['cless-grinder', 'viannapoes']),
  ('Coert, Tech Savant', ['coert-tech-savant', 'hawaiishirt', 'coerts-bong', 'texas-pizza']),
  ('FPS Coert', ['fps-coert', 'mouse']),
  ('Flightsim Coert', ['flightsim-coert', 'yoke-pedals']),
  ('Jeffrey, The Strongman', ['jeffrey-strongman', 'dumbbells', 'gym']),
  ('Jeffrey, The Silent Gambler', ['jeffrey-silent-gambler']),
  ('Jeffrey, The Maple', ['jeffrey-maple']),
  ('Ming', ['ming-natural', 'mings-daggoe']),
  ('Ronald, Dr. Phill-osoof', ['ronald-dr-phill-osoof', 'fles-fireman']),
  ('Ronald, The Master Chef', ['ronald-master-chef', 'koksmes', 'chefs-special', 'ronald-kip', 'ronnies-kitchen']),
  ('Parkour West', ['parkour-west']),
  ('Martin', ['martin-precision-driver']),
  ('Youri', ['youri-speedrunner', 'blikje-monsteros']),
]
used = [i for _, ids in SETS for i in ids]
assert len(used) == len(set(used)) and all(i in cards for i in used), 'bad id'
loose = sorted((c for c in cards.values() if c['id'] not in used), key=lambda c: (['energy', 'piecie', 'snelle', 'place'].index(c['kind']), c['number']))
order = used + [c['id'] for c in loose]
assert len(order) == len(cards)
new = {cid: n + 1 for n, cid in enumerate(order)}

def sub(m):
    return '{"id": "%s", "number": %d' % (m.group(1), new[m.group(1)])
out, k = re.subn(r'\{"id": "([^"]+)", "number": \d+', sub, src)
assert k == len(cards)
open(path, 'w', encoding='utf8').write(out)
for cid in order:
    c = cards[cid]
    print('#%03d  %-4s -> #%03d  %-7s %s %s' % (c['number'], '', new[cid], c['kind'], c['name'], c.get('epithet', '')))
