# Renumbers data/deck.json per set (Gandalf, 9 Dec 2026). Edit SETS, then: python3 tools/renumber-sets.py data/deck.json && node tools/make-deck-js.cjs
# Keep SETS the same as tests/proto-bench-v2/card-numbers-per-set.test.ts.
import json, re, sys
path = sys.argv[1]
src = open(path, encoding='utf8').read()
cards = {c['id']: c for c in json.loads(src)['cards']}

SETS = [
  ('The Protector', ['protector']),
  ('DJ 80/20', ['dj-8020', 'draaitafels']),
  ('Gandoe, The Cloude Wizard', ['gandoe-cloude-wizard', 'keyboard', 'magicprompt']),
  ('Gandoe, The Destroyer', ['gandoe-destroyer', 'boxing-gloves', 'de-box', 'de-belt', 'shadowboxen']),
  ('Michelle, Iron Tuk', ['michelle-iron-tuk', 'bowie-stormey', 'knijpkat']),
  ('Tuk', ['tuk-healing-spirit', 'eendjes-voeren', 'thuiszorg']),
  ('Aad', ['aad-master-key', 'turblow', 'terras-aad']),
  ('Alyssa', ['alyssa-bulldozer', 'katten-vogels', 'rugbybal', 'rugby-training']),
  ('Binti', ['binti-sharp-tongue', 'varkenspootjes', 'tony', 'roast-boekje']),
  ('Chris, The Beatmaker', ['chris-beatmaker', 'perfect-stepchart']),
  ('Chris, Widestance', ['chris-widestance', 'dancepad']),
  ('Cless', ['cless-grinder', 'late-night-clicks']),
  ('Coert, Tech Savant', ['coert-tech-savant', 'hawaiishirt', 'coerts-bong', 'texas-pizza']),
  ('FPS Coert', ['fps-coert', 'mouse', 'night-vision']),
  ('Flightsim Coert', ['flightsim-coert', 'yoke-pedals', 'de-cockpit']),
  ('Jeffrey, The Strongman', ['jeffrey-strongman', 'dumbbells', 'gym', 'jeffreys-plates']),
  ('Jeffrey, The Silent Gambler', ['jeffrey-silent-gambler', 'lucky-coin', 'punto-banco']),
  ('Jeffrey, The Maple', ['jeffrey-maple', 'autoclicker']),
  ('Ming', ['ming-natural', 'mings-daggoe', 'zwoele-ming-power']),
  ('Ronald, Dr. Phill-osoof', ['ronald-dr-phill-osoof', 'fles-fireman', 'obby-keuken']),
  ('Ronald, The Master Chef', ['ronald-master-chef', 'koksmes', 'chefs-special', 'ronald-kip', 'ronnies-kitchen']),
  ('Parkour West', ['parkour-west', 'grip-schoenen', 'de-daken']),
  ('Martin', ['martin-precision-driver', 'racestuur', 'track-highscore', 'circuit-zandvoort']),
  ('Youri', ['youri-speedrunner', 'blikje-monsteros', 'youris-beta', 'youris-woonkamer']),
  # The new Mosje sets (9 Dec 2026), after Youri in this order.
  ('Alyssa, Fissa Fissa!', ['alyssa-fissa-fissa']),
  ('AZN Cless', ['azn-cless-wild-card', 'viannapoes', 'chestpress']),
  ('Cless, The Teacher', ['cless-teacher', 'kanji-flashcards', 'homeschool']),
  ('Coert, KasteLuck', ['coert-kasteluck', 'tezloezoe', 'toploader', 'pre-order-market', 'boosterpackkie']),
  ('Martin, Senor West', ['martin-senor-west', 'senor-wests-sombrero', 'those-eyelashes-tho']),
  ('FPS West', ['fps-west', 'minimap', 'blaze-grenade']),
  ('Jisca', ['jisca-maestro', 'het-podium', 'gekke-vogels']),
]
used = [i for _, ids in SETS for i in ids]
assert len(used) == len(set(used)) and all(i in cards for i in used), 'bad id'
# Loose cards: Energy, Piecies, Substances (own list since 9 Dec), Snelle, Places; inside each, the old order.
group = lambda c: 'substance' if c['kind'] == 'piecie' and c.get('subtype') == 'Substance' else c['kind']
loose = sorted((c for c in cards.values() if c['id'] not in used), key=lambda c: (['energy', 'piecie', 'substance', 'snelle', 'place'].index(group(c)), c['number']))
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
