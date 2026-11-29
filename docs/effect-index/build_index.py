"""Build the MOSJES Effect Index from the 15 Nov handover cards.json plus the
Bench v2 prototype deck and the 29 Nov attack ideas (hand-tagged below).
Usage: python3 -I build_index.py <cards.json> <out_dir>
"""
import json, re, sys, collections

src, out = sys.argv[1], sys.argv[2]
D = json.load(open(src))

# ── Vocabulary ────────────────────────────────────────────────────────────
EFFECTS = {  # id: (family, canonical phrasing / what the handler does)
 'MP_GAIN': ('MP', 'One of your Mosjes gains X MP.'),
 'MP_LOSS': ('MP', 'Target 1 opponent Mosje. It loses X MP.'),
 'MP_COST': ('MP', 'One of your Mosjes loses X MP; … (a price, paid first)'),
 'MP_SHIELD': ('MP', '… loses X less MP (each time / from attacks).'),
 'MP_DRAIN': ('MP', 'An opponent Mosje loses X MP and one of yours gains X MP.'),
 'MP_CAP': ('MP', "A Mosje can't lose more than X MP at once."),
 'MP_SWAP': ('MP', 'Swap the MP of two Mosjes.'),
 'MP_GAIN_BOOST': ('MP', 'Aura: other MP gains (e.g. food) give X more.'),
 'POWER_UP': ('Combat', '… gets +X Power (this turn / Attach / Place).'),
 'POWER_DOWN': ('Combat', '… gets −X Power.'),
 'SET_POWER': ('Combat', "One of your Mosjes copies a target's Power this turn."),
 'MULTI_ATTACK': ('Combat', 'Its attack hits both opponent Mosjes.'),
 'KO': ('Combat', 'Send 1 target opponent Mosje with X MP or less to the Welloe pile.'),
 'DOT': ('Combat', 'It loses X MP at the end of N turns.'),
 'THORNS': ('Combat', 'When attacked: the attacker loses X MP.'),
 'LOCK': ('Combat', "… can't attack / attempt a Quest / play Snelle / gain MP."),
 'LEVEL_DOWN': ('Combat', 'A Mosje drops one level.'),
 'DRAW': ('Cards', 'Draw X.'),
 'LOOT': ('Cards', 'Draw X, then discard Y (or discard then draw).'),
 'SCRY': ('Cards', 'Look at the top X cards of a deck; reorder / take 1.'),
 'PEEK_DECK': ('Cards', "Look at the top X cards of the opponent's deck."),
 'PEEK_HAND': ('Cards', "Look at (part of) your opponent's hand."),
 'DISCARD_OPP': ('Cards', 'Your opponent discards 1 card.'),
 'HAND_SWAP': ('Cards', "Put a card from the opponent's hand on the bottom of their deck; they draw 1."),
 'RECYCLE': ('Cards', 'Take 1 card from your discard pile into your hand.'),
 'TUTOR': ('Cards', 'Search your deck for a X and put it in your hand.'),
 'REVIVE': ('Cards', 'Summon a Mosje from a Welloe pile.'),
 'STEAL': ('Cards', "Take control of an opponent's card."),
 'WILDCARD': ('Cards', 'This card counts as any card a requirement asks for.'),
 'DIE_PLUS': ('Dice', '+X die on a Quest.'),
 'DIE_MINUS': ('Dice', '… rolls X die less.'),
 'REROLL': ('Dice', 'Reroll X die.'),
 'REROLL_OPP': ('Dice', 'Your opponent rerolls all those dice.'),
 'GAMBLE': ('Dice', 'Roll 1 die: a result table (1–2 / 3–4 / 5–6).'),
 'QUEST_EASE': ('Dice', 'Your next Quest needs 1 success less.'),
 'QUEST_SWING': ('Dice', 'Quest wins give X more, losses cost X more.'),
 'QUEST_DICE_SET': ('Dice', 'On these Quests every Mosje rolls X dice.'),
 'ENERGY_GAIN': ('Energy', 'Gain X Energy this turn.'),
 'COST_DOWN': ('Energy', '… costs X Energy less (min 0).'),
 'COST_UP': ('Energy', '… pays X Energy more.'),
 'STAKE_BOOST': ('Energy', 'Staked Energy counts as 1 more.'),
 'EXTRA_USE': ('Tempo', 'Use an ability / activate a Piecie one more time.'),
 'COPY': ('Tempo', 'A Piecie effect happens a second time / for you too.'),
 'ATTACH_LIMIT': ('Tempo', 'This Mosje can hold X attachments.'),
 'CANCEL': ('Protection', 'Cancel it.'),
 'REDIRECT': ('Protection', 'Another target / Mosje takes it instead.'),
 'UNTARGETABLE': ('Protection', "Your opponent's cards can't target this Mosje."),
 'SAVE': ('Protection', "… isn't sent to the Welloe pile / can't drop a level."),
 'PLACE_DESTROY': ('Protection', 'Destroy the Place.'),
 # Bench (HP) system
 'ATTACK': ('Bench', 'Attack for X damage (cost in Energy pips).'),
 'DAMAGE_PER_ROLL': ('Bench', 'Roll N dice: X damage for each 4+.'),
 'DAMAGE_BONUS_IF': ('Bench', 'This attack does +X if a condition is true.'),
 'BENCH_DAMAGE': ('Bench', "Put X damage on one of your opponent's Benched Mosjes."),
 'SELF_DAMAGE': ('Bench', 'Put X damage on your own Mosje(s) (a price).'),
 'HEAL': ('Bench', 'Remove X damage from a Mosje.'),
 'DAMAGE_REDUCE': ('Bench', 'It takes X less damage from attacks.'),
 'PREVENT_DAMAGE': ('Bench', 'Prevent all damage from attacks to it.'),
 'ATTACK_BOOST': ('Bench', 'Attacks do +X.'),
 'ENERGY_ATTACH': ('Bench', 'Attach extra Energy (from hand / discard / deck).'),
 'ENERGY_DISCARD_SELF': ('Bench', 'Discard X Energy from this Mosje (a price).'),
 'ENERGY_DISCARD_OPP': ('Bench', "Discard X Energy from the opponent's Active."),
 'RETREAT_LOCK': ('Bench', "The Defending Mosje can't retreat."),
 'RETREAT_FREE': ('Bench', 'Retreat for free.'),
 'BENCH_SEARCH': ('Bench', 'Put X Mosjes from your deck onto your Bench.'),
 'BASIC_ENERGY': ('Bench', 'Basic Energy of one type (no text).'),
}
# Same job in the other system: share the handler, swap the resource.
TWIN = {'HEAL': 'MP_GAIN', 'DAMAGE_REDUCE': 'MP_SHIELD', 'ATTACK_BOOST': 'POWER_UP',
        'SELF_DAMAGE': 'MP_COST', 'BENCH_DAMAGE': 'MP_LOSS', 'PREVENT_DAMAGE': 'MP_SHIELD',
        'DAMAGE_PER_ROLL': 'GAMBLE', 'RETREAT_LOCK': 'LOCK', 'RETREAT_FREE': 'COST_DOWN',
        'BENCH_SEARCH': 'TUTOR', 'ENERGY_ATTACH': 'ENERGY_GAIN'}
# One-card effects that could be a variant of a shared handler.
FOLD = {'REROLL_OPP': 'REROLL (target: opponent, all dice)', 'MP_SWAP': 'own handler (keep)',
        'SET_POWER': 'POWER_UP (amount = target Power)', 'MULTI_ATTACK': 'flag on the attack, not an effect',
        'DOT': 'MP_LOSS + duration "2 ticks"', 'LEVEL_DOWN': 'own handler (keep)',
        'MP_CAP': 'MP_SHIELD (cap mode)', 'HAND_SWAP': 'DISCARD_OPP (destination: deck bottom) + DRAW',
        'QUEST_EASE': 'own handler (keep)', 'QUEST_DICE_SET': 'DIE_PLUS (set mode)',
        'COST_UP': 'COST_DOWN (negative amount)', 'STAKE_BOOST': 'own handler (Jeffrey only)',
        'PEEK_DECK': 'SCRY (deck: opponent, no reorder)', 'WILDCARD': 'own handler (keep)',
        'ATTACH_LIMIT': 'rule flag on the Mosje', 'BASIC_ENERGY': 'no effect (3 cards, one row)', 'MP_GAIN_BOOST': 'aura modifier on MP_GAIN',
        'ENERGY_DISCARD_OPP': 'ENERGY_DISCARD_SELF (target: opponent)',
        'ENERGY_DISCARD_SELF': 'ENERGY_DISCARD_OPP (target: self)',
        'RETREAT_LOCK': 'LOCK (what: retreat)', 'RETREAT_FREE': 'COST_DOWN (what: retreat)',
        'PREVENT_DAMAGE': 'DAMAGE_REDUCE (amount: all)', 'PAY_MP': 'MP_COST (same handler)', 'NEEDS_PIECIES_ACTIVATED': 'the Combo counter (Piecies activated this turn)', 'ROLL_MATCH': 'own roll check (keep)', 'ROLL_NONE': 'no roll (keep)', 'BENCH_SEARCH': 'TUTOR (to: Bench)'}
DURATIONS = {'INSTANT', 'THIS_TURN', 'OPP_TURN', 'UNTIL_NEXT_END', 'ATTACH', 'PLACE', 'ONCE', 'UPKEEP', 'NEXT_OPP_TURN'}
TRIGGERS = {'START_OF_TURN', 'END_OF_TURN', 'ON_QUEST_WIN', 'ON_QUEST_FAIL', 'ON_PLACE', 'COMBO', 'DISCARDED',
            'on Quest start', 'on activate Piecie', 'on activate gear', 'on any Quest roll', 'on opponent Quest',
            'on opponent attack', 'on opponent card', 'on opponent roll', 'when attacked', 'ON_ATTACH', 'ON_KO', 'ON_MOVE_UP'}
ALIAS = {'LOCK (attack)': ('LOCK', 'attack'), 'LOCK (MP gain)': ('LOCK', 'MP gain'),
         'DISCARD_OPP (their choice)': ('DISCARD_OPP', 'their choice'), 'DRAW (mulligan)': ('DRAW', 'mulligan'),
         'SCRY (opponent)': ('SCRY', 'opponent deck'), 'UNTARGETABLE (MP loss)': ('UNTARGETABLE', 'MP loss only'),
         'HAND_SWAP (new)': ('HAND_SWAP', ''), 'QUEST_EASE (new)': ('QUEST_EASE', ''),
         'MP_GAIN boost': ('MP_GAIN_BOOST', ''), 'Quest swing': ('QUEST_SWING', ''), 'Quest dice': ('QUEST_DICE_SET', ''),
         'ATTACH limit': ('ATTACH_LIMIT', ''), 'stake boost': ('STAKE_BOOST', ''), 'multi-attack': ('MULTI_ATTACK', '')}
MODS_RENAME = {'UPKEEP (new)': 'UPKEEP', '2 ticks': 'DOT: 2 ticks', 'scales with ATTACH': 'scales with attachments'}


def classify(tokens):
    eff, dur, trig, mods = [], [], [], []
    for t in [x.strip() for x in tokens.split(' · ') if x.strip()]:
        t = MODS_RENAME.get(t, t)
        if t in ALIAS:
            e, v = ALIAS[t]; eff.append((e, v)); continue
        if t in EFFECTS:
            eff.append((t, '')); continue
        if t in DURATIONS: dur.append(t); continue
        if t in TRIGGERS: trig.append(t); continue
        mods.append(t)
    return eff, dur, trig, mods


rows = []  # one row per card / ability
for c in D['cards']:
    kind = c['kind'] + (f" · {c['subtype']}" if c['subtype'] else '')
    rows.append(dict(name=c['name'], kind=kind, system='Core', set='starter' if c['starter'] else ('chase' if c['chase'] else 'booster'),
                     text=c['text'], tags=c['templates']))
for m in D['mosjes']:
    rows.append(dict(name=m['name'], kind=f"Mosje ability · {m['type']}", system='Core', set=m['set'], text=m['ability'], tags=m['templates']))

# ── Bench v2 prototype deck (28 Nov) and attack ideas (29 Nov), hand-tagged ──
BENCH = [
 ('Jeffrey, The Strongman', 'Mosje · Physical', 'proto', 'Ability: can hold 3 tools. Opdrukken [P] 20; Deadlift [P * *] 60', 'ATTACH_LIMIT · ATTACK'),
 ('Michelle, Iron Tuk', 'Mosje · Physical', 'proto', 'Ability: takes 10 less damage from attacks. Ironman [P *] 40', 'DAMAGE_REDUCE · ATTACK'),
 ('Alyssa, The Bulldozer', 'Mosje · Physical', 'proto', 'Ability: with 50+ damage, Charge! does +20. Charge! [P *] 50, put 10 damage on Alyssa', 'DAMAGE_BONUS_IF · ATTACK · SELF_DAMAGE'),
 ('Gandoe, The Cloude Wizard', 'Mosje · Digital', 'proto', 'Vibe Coded [D *] 40; Hocus Pocus [D * *] roll 3 dice, 20 per 4+', 'ATTACK · DAMAGE_PER_ROLL'),
 ('Youri, The Speedrunner', 'Mosje · Digital', 'proto', 'Ability: once per turn from the Bench, draw 1. World Record Run [D] 20, +30 if he moved up this turn', 'DRAW · once per turn · ATTACK · DAMAGE_BONUS_IF · ON_MOVE_UP'),
 ('Coert, The Hawaiian Tech Savant', 'Mosje · Digital', 'proto', 'Aloha Tech Support [D *] 30; attach 1 Basic Energy from your discard pile to a Benched Mosje', 'ATTACK · ENERGY_ATTACH'),
 ('Ronald, Dr. Phill-osoof', 'Mosje · Creative', 'proto', "Nog Eén Shotje [C] 20; Ongevraagd Advies [C * *] 50, the Defending Mosje can't retreat next turn", 'ATTACK · RETREAT_LOCK · NEXT_OPP_TURN'),
 ('Binti, The Sharp Tongue', 'Mosje · Creative', 'proto', 'Binti Brandt [C *] 20; also 20 damage to a Benched Mosje', 'ATTACK · BENCH_DAMAGE'),
 ('Physical / Digital / Creative Energy', 'Basic Energy', 'proto', 'Basic Energy', 'BASIC_ENERGY'),
 ('Kannetje Melk', 'Special Energy', 'proto', 'When you attach this: remove 10 damage from that Mosje.', 'HEAL · ON_ATTACH'),
 ('Ronald Kip', 'Special Energy', 'proto', 'When you attach this: remove 20 damage from that Mosje.', 'HEAL · ON_ATTACH'),
 ('Dikke Jonko', 'Special Energy', 'proto', 'When attached to a Gandoe, West, Michelle, Chris or Cless: remove 20 damage.', 'HEAL · ON_ATTACH · friend check'),
 ('Varkenspootjes', 'Special Energy', 'proto', 'When attached to a Binti: remove 30 damage.', 'HEAL · ON_ATTACH · friend check'),
 ("Coert's Bong", 'Special Energy', 'proposal', 'A Coert with this attached takes 20 less damage.', 'DAMAGE_REDUCE · ATTACH · friend check'),
 ("Ronald's Fles Fireman", 'Special Energy', 'proposal', "When attached to a Ronald: its attacks do +20 this turn.", 'ATTACK_BOOST · ON_ATTACH · THIS_TURN · friend check'),
 ('Te Hard Gaan', 'Piecie · attack', 'proto', "Your Active's attacks do +20 this turn. Put 10 damage on it.", 'ATTACK_BOOST · SELF_DAMAGE · THIS_TURN'),
 ('Kleine Taks', 'Piecie · attack', 'proto', "Cost 1. Put 20 damage on one of your opponent's Benched Mosjes.", 'BENCH_DAMAGE'),
 ('Rebouleh', 'Piecie · substance', 'proto', 'Attach 1 Basic Energy from your hand to a Benched Mosje. Put 10 damage on it.', 'ENERGY_ATTACH · SELF_DAMAGE'),
 ('Kan het?!', 'Piecie · substance', 'proto', 'Roll 1 die. 1–4: it takes 10 damage. 5–6: remove 40 damage.', 'GAMBLE · HEAL · SELF_DAMAGE'),
 ('Bowie & Stormey', 'Piecie · pet (tool)', 'proto', 'Attach: takes 10 less damage. A Gandoe or Michelle: 20 less.', 'DAMAGE_REDUCE · ATTACH · friend bonus'),
 ('The Protector', 'Snelle', 'proto', 'Opponent turn, when one of your Mosjes would take damage: it takes 30 less.', 'DAMAGE_REDUCE · when attacked'),
 ('Ff Haaltje Nemen', 'Snelle', 'proto', 'Opponent turn, when your Active is Knocked Out: draw 2.', 'DRAW · ON_KO'),
 ('Gym', 'Place', 'proto', 'Attacks by Physical Mosjes do +10.', 'ATTACK_BOOST · PLACE'),
 ('Arcade', 'Place', 'proto', 'Once per turn, retreat a Digital Mosje for free.', 'RETREAT_FREE · PLACE · once per turn'),
 ('Bank Chilling', 'Place', 'proto', 'At the end of each turn, remove 10 damage from every Benched Mosje.', 'HEAL · PLACE · END_OF_TURN'),
 ('Ronnie\'s Kitchen (Bench draft)', 'Place', 'proposal', 'Once during your turn, attach 1 extra Energy to a Ronald.', 'ENERGY_ATTACH · PLACE · friend check'),
 ('Blikje Monsteros (Bench draft)', 'Piecie · substance', 'proposal', 'Put 10 damage on one of your Mosjes; attach 1 extra Energy from your hand to it. A Youri takes no damage.', 'SELF_DAMAGE · ENERGY_ATTACH · friend bonus'),
 ('Tesla Laadkabel (Bench draft)', 'Piecie · gear', 'proposal', 'Attach 1 Basic Energy from your discard pile to a Digital Mosje.', 'ENERGY_ATTACH · needs DIGITAL'),
 # 29 Nov ideas (from a Pokémon pack)
 ('Dubbel of Niks', 'Attack idea · Jeffrey, The Silent Gambler', 'idea', "[C *] 20. Roll until 1–3; each 4+ discards 1 Energy from the opponent's Active (max 2).", 'ATTACK · ENERGY_DISCARD_OPP · GAMBLE'),
 ('Moshpit', 'Attack idea · Alyssa, Fissa Fissa!', 'idea', '[P * *] 70. Also 10 damage on each of your own Benched Mosjes.', 'ATTACK · SELF_DAMAGE'),
 ('Volle Stang', 'Attack idea · Jeffrey, The Strongman', 'idea', '[P * *] 40+. With a tool attached: +30.', 'ATTACK · DAMAGE_BONUS_IF'),
 ('Mise en Place', 'Attack idea · Ronald, The Master Chef', 'idea', '[P] Search your deck for Ronald Kip or Kannetje Melk and attach it.', 'ENERGY_ATTACH'),
 ('Saaie Les', 'Attack idea · Cless, The Teacher', 'idea', "[C *] 20. Roll 4+: the Defending Mosje can't attack next turn.", 'ATTACK · GAMBLE · LOCK (attack) · NEXT_OPP_TURN'),
 ('Headshot (attack)', 'Attack idea · FPS Coert', 'idea', "[D *] Put 30 damage on one opponent Benched Mosje.", 'BENCH_DAMAGE'),
 ('Vol Gas', 'Attack idea · Martin, The Precision Driver', 'idea', '[D * *] 80. Discard 1 Digital Energy from Martin.', 'ATTACK · ENERGY_DISCARD_SELF'),
 ('Kattenknuffel', 'Attack idea · Tuk, The Healing Spirit', 'idea', '[C *] 20+. Roll 4+: +20 and remove 20 damage from Tuk.', 'ATTACK · GAMBLE · DAMAGE_BONUS_IF · HEAL'),
 ('Sparren', 'Attack idea · Michelle, Iron Tuk', 'idea', '[P *] 30×. Roll 2 dice, 30 per 4+. A Gandoe on your Bench: 3 dice.', 'DAMAGE_PER_ROLL · friend check'),
 ('Feestje!', 'Attack idea · Martin, Señor West', 'idea', '[*] Put up to 2 Mosjes from your deck onto your Bench.', 'BENCH_SEARCH'),
 ('Over Alle Daken (attack)', 'Attack idea · Parkour West', 'idea', '[P *] 50. Roll: 1–3 nothing; 4+ prevent all damage to West next turn.', 'ATTACK · GAMBLE · PREVENT_DAMAGE · NEXT_OPP_TURN'),
 ('Groepsapp', 'Piecie idea · trick', 'idea', 'Look at your top 7 cards; take a Snelle or Place into your hand; shuffle the rest back.', 'SCRY · TUTOR'),
]
for n, k, s, t, tags in BENCH:
    rows.append(dict(name=n, kind=k, system='Bench', set=s, text=t, tags=tags))

for r in rows:
    r['eff'], r['dur'], r['trig'], r['mods'] = classify(r['tags'])
    unknown = [e for e, _ in r['eff'] if e not in EFFECTS]
    assert not unknown, (r['name'], unknown)

# ── Personal Quests: parse Needs / Pay / Roll into shared parts ───────────
def pq_parts(text):
    p = []
    n = re.search(r'\*\*Needs:\*\*(.*?)(\*\*|$)', text)
    if n:
        s = n.group(1).lower()
        if 'in play' in s: p.append('NEEDS_PLACE_IN_PLAY')
        if 'ready' in s: p.append('NEEDS_CARD_READY')
        if 'hand' in s: p.append('NEEDS_HAND_SIZE')
        if ' mp' in s: p.append('NEEDS_MP')
        if 'mosjes on your field' in s or 'mosje on your field' in s: p.append('NEEDS_FIELD_COUNT')
        if 'activated' in s: p.append('NEEDS_PIECIES_ACTIVATED')
        if not any(x.startswith('NEEDS') for x in p): p.append('NEEDS_OTHER')
    y = re.search(r'\*\*Pay:\*\*(.*?)(\*\*|$)', text)
    if y:
        s = y.group(1).lower()
        if 'energy' in s: p.append('PAY_ENERGY')
        if 'discard' in s: p.append('PAY_DISCARD')
        if 'loses' in s: p.append('PAY_MP')
    rl = re.search(r'\*\*Roll:\*\*(.*)', text)
    if rl:
        s = rl.group(1)
        if "can't fail" in s: p.append('ROLL_NONE')
        elif 'same' in s: p.append('ROLL_MATCH')
        elif re.search(r'Need \d× ⚅\.', s): p.append('ROLL_SIXES')
        else: p.append('ROLL_THRESHOLD')
        if 'and 1 ▣' in s: p.append('ROLL_TWO_TRAITS')
        if 'per 2 Energy' in s or 'Each ⚅' in s: p.append('ROLL_EXTRA_DICE')
    return p

for q in D['personalQuests']:
    rows.append(dict(name=q['name'], kind=f"Personal Quest · {q['type'] or q['mosje']}", system='Core', set=q['set'], text=q['text'],
                     tags='', eff=[(x, '') for x in pq_parts(q['text'])], dur=[], trig=[], mods=[], pq=True))
for k, v in {'NEEDS_PLACE_IN_PLAY': 'Needs: a named Place in play.', 'NEEDS_CARD_READY': 'Needs: a (kind of) Piecie ready.',
             'NEEDS_HAND_SIZE': 'Needs: a hand-size check (yours or the opponent\'s).', 'NEEDS_MP': 'Needs: an MP check / MP change on this Mosje.',
             'NEEDS_FIELD_COUNT': 'Needs: a Mosje-count check on the field.', 'NEEDS_PIECIES_ACTIVATED': 'Needs: N Piecies activated this turn.',
             'NEEDS_OTHER': 'Needs: something else.', 'PAY_ENERGY': 'Pay: Energy.', 'PAY_DISCARD': 'Pay: discard cards (hand or ready).',
             'PAY_MP': 'Pay: this Mosje loses MP.', 'ROLL_THRESHOLD': 'Roll: N× X+ on dice per trait star.',
             'ROLL_MATCH': 'Roll: any 2 the same.', 'ROLL_SIXES': 'Roll: N× a 6.', 'ROLL_NONE': "Roll: none, it can't fail.",
             'ROLL_TWO_TRAITS': 'Roll: dice from two traits.', 'ROLL_EXTRA_DICE': 'Roll: extra dice (per Energy / per 6).'}.items():
    EFFECTS[k] = ('Personal Quest', v)

# ── Index ────────────────────────────────────────────────────────────────
idx = collections.OrderedDict()
for r in rows:
    for e, v in r['eff']:
        idx.setdefault(e, []).append((r, v))
cnt = lambda e: len(idx.get(e, []))
status = lambda e: 'Shared' if cnt(e) >= 2 else ('Single' if cnt(e) == 1 else 'Unused')

modidx = collections.defaultdict(list)
for r in rows:
    for m in r['dur']: modidx[('Duration', m)].append(r)
    for m in r['trig']: modidx[('Trigger', m)].append(r)
    for m in r['mods']: modidx[('Condition / cost', m)].append(r)

def esc(s): return str(s).replace('|', '\\|').replace('\n', ' ')

L = []
w = L.append
core = [r for r in rows if r['system'] == 'Core']
bench = [r for r in rows if r['system'] == 'Bench']
w('# Obby Card Game 2.0 - Effect Index (29 Nov)')
w('')
w('> **What this is:** every card, its effect parts, and whether each part is **Shared** (used by 2+ cards: build one handler with parameters) or **Single** (one card only). Goal: Claude Code writes one handler per effect ID, never one per card. **This is a reference, not a ruling.** Card texts stay owned by the Wording Pass (core) and the Bench docs (exploration).')
w('')
w(f"**Sources:** `docs/obby-2.0/handover/cards.json` on branch `card/mosje-roster-7nov` (15 Nov handover: {len(D['cards'])} cards, {len(D['mosjes'])} Mosje abilities, {len(D['personalQuests'])} Personal Quests), the Bench v2 prototype deck (28 Nov), the Bench Variant Proposal (Special Energy drafts) and the Pokémon attack ideas (29 Nov). Generated by `build_index.py`; rerun it after card changes instead of editing by hand.")
w('')
w(f"**Totals:** {len(core)} core entries · {len(bench)} Bench entries · {len(idx)} effect IDs, of which {sum(1 for e in idx if cnt(e)>=2)} Shared and {sum(1 for e in idx if cnt(e)==1)} Single.")
w('')
w('## How to read it')
w('- **Effect ID** = the verb, one handler in code (see the Effect Library §1: `{ effect, target, amount, trigger, duration, needs, friendBonus }`).')
w('- **Duration, trigger and condition** are parameters, not effects. They get their own small index (part 3) because they are shared even more.')
w('- **System:** *Core* = the MP/Level game (rules of 15 Nov, FINAL for starters). *Bench* = the Pokémon-style HP/Energy exploration (not FINAL). The **Core twin** column shows when a Bench effect does the same job as a Core one with another resource (damage instead of MP), so one handler can serve both with a `resource` parameter.')
w('- **Fold into** (Single effects): a suggestion for which Shared handler it can be a variant of, so it costs no new code.')
w('- Variants in brackets (e.g. `LOCK (attack)`) are parameters of the same handler.')
w('')
w('## 1. Effect index')
fam_order = ['MP', 'Combat', 'Cards', 'Dice', 'Energy', 'Tempo', 'Protection', 'Bench', 'Personal Quest']
for fam in fam_order:
    ids = [e for e in EFFECTS if EFFECTS[e][0] == fam and e in idx]
    if not ids: continue
    w(f'\n### {fam}')
    w('| Effect ID | What it does | Cards | Status | Core twin / fold into | Used by |')
    w('|---|---|---|---|---|---|')
    for e in sorted(ids, key=lambda e: -cnt(e)):
        users = []
        for r, v in idx[e]:
            users.append(esc(r['name']) + (f' *({v})*' if v else '') + (' *(B)*' if r['system'] == 'Bench' else ''))
        note = TWIN.get(e, '')
        note = f'twin: `{note}`' if note else ''
        if cnt(e) == 1 and e in FOLD: note = (note + ' · ' if note else '') + 'fold: ' + FOLD[e]
        w(f"| `{e}` | {esc(EFFECTS[e][1])} | {cnt(e)} | {status(e)} | {note} | {' · '.join(users)} |")
w('')
w('*(B)* = Bench system card or idea.')

w('\n## 2. Effect IDs worth a look')
singles = [e for e in idx if cnt(e) == 1 and not e.startswith(('NEEDS', 'PAY', 'ROLL')) and e != 'BASIC_ENERGY']
w(f"- **Single effects ({len(singles)}):** " + ', '.join(f'`{e}` ({esc(idx[e][0][0]["name"])})' for e in singles) + '. Most can fold into a Shared handler (see the table); the ones marked "keep" really are their own thing.')
top = sorted([e for e in idx if not e.startswith(('NEEDS', 'PAY', 'ROLL'))], key=lambda e: -cnt(e))[:6]
w('- **Busiest handlers** (build and test these first): ' + ', '.join(f'`{e}` ×{cnt(e)}' for e in top) + '.')
w('- **Bench ↔ Core twins:** ' + ', '.join(f'`{b}` = `{c}`' for b, c in TWIN.items() if b in idx) + '. Write them once with a `resource: "MP" | "HP"` parameter and both systems stay cheap to switch between.')

w('\n## 3. Durations, triggers, conditions')
w('| Kind | Tag | Cards | Used by |')
w('|---|---|---|---|')
for (k, m), rs in sorted(modidx.items(), key=lambda kv: (kv[0][0], -len(kv[1]))):
    names = ' · '.join(esc(r['name']) + (' *(B)*' if r['system'] == 'Bench' else '') for r in rs)
    w(f'| {k} | `{esc(m)}` | {len(rs)} | {names} |')
w('\nNote: many core cards carry no duration tag in the Wording Pass. Treat a Piecie or Snelle without one as `INSTANT` and a Place as `PLACE`.')

w('\n## 4. Card list (core)')
w('Card texts are not repeated here: they live in the Wording Pass (and in `effect-index.json`).')
groups = [('Piecies', lambda r: r['kind'].startswith('piecie')), ('Snelle', lambda r: r['kind'].startswith('snelle')),
          ('Places', lambda r: r['kind'].startswith('place')), ('Mosje abilities', lambda r: r['kind'].startswith('Mosje ability')),
          ('Personal Quests', lambda r: r.get('pq'))]
for title, f in groups:
    rs = [r for r in core if f(r)]
    w(f'\n### {title} ({len(rs)})')
    w('| Card | Kind · set | Effects | Duration · trigger · condition | All shared? |')
    w('|---|---|---|---|---|')
    for r in sorted(rs, key=lambda r: r['name'].lower()):
        effs = ', '.join(f'`{e}`' + (f' ({v})' if v else '') for e, v in r['eff'])
        other = ', '.join(r['dur'] + r['trig'] + r['mods'])
        allsh = 'yes' if all(cnt(e) >= 2 for e, _ in r['eff']) else 'no: ' + ', '.join(e for e, _ in r['eff'] if cnt(e) < 2)
        w(f"| {esc(r['name'])} | {esc(r['kind'])} · {r['set']} | {effs} | {esc(other)} | {allsh} |")

w('\n## 5. Card list (Bench prototype, drafts and ideas)')
w('Exploration only. *proto* = in the Bench v2 prototype deck · *proposal* = draft in the Bench Variant Proposal · *idea* = Pokémon attack ideas (29 Nov).')
w('| Card | Kind | Source | Effects | Duration · trigger · condition | Text |')
w('|---|---|---|---|---|---|')
for r in bench:
    effs = ', '.join(f'`{e}`' for e, _ in r['eff'])
    other = ', '.join(r['dur'] + r['trig'] + r['mods'])
    w(f"| {esc(r['name'])} | {esc(r['kind'])} | {r['set']} | {effs} | {esc(other)} | {esc(r['text'])} |")

w('\n## 6. Keeping it up to date')
w('- New card: tag it in the Wording Pass (or the Bench doc) with existing effect IDs first. Only add a new ID when no existing handler can do it with a parameter.')
w('- Then rerun `python3 build_index.py cards.json .` and replace this doc. The JSON version (`effect-index.json`) is for code.')
w('- Not in the index yet: the 17 archived cards and the 38 generic Quests (number tables, no effects).')

open(f'{out}/effect-index.md', 'w').write('\n'.join(L) + '\n')
J = {'effects': {e: {'family': EFFECTS[e][0], 'does': EFFECTS[e][1], 'count': cnt(e), 'status': status(e),
                     'coreTwin': TWIN.get(e), 'foldInto': FOLD.get(e) if cnt(e) == 1 else None,
                     'cards': [{'name': r['name'], 'system': r['system'], 'variant': v or None} for r, v in idx[e]]} for e in idx},
     'cards': [{'name': r['name'], 'kind': r['kind'], 'system': r['system'], 'set': r['set'], 'text': r['text'],
                'effects': [{'id': e, 'variant': v or None} for e, v in r['eff']], 'durations': r['dur'], 'triggers': r['trig'],
                'conditions': r['mods']} for r in rows]}
json.dump(J, open(f'{out}/effect-index.json', 'w'), ensure_ascii=False, indent=1)
print(len(rows), 'rows', len(idx), 'effects', sum(1 for e in idx if cnt(e) >= 2), 'shared')
