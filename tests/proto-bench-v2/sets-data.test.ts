// Bench v2: the data of the sets plan cards (Gandalf, 9 Dec 2026: docs/proto-bench-v2/SETS-PLAN-9-dec-2026.md).
// Every new card is in the pool with the approved text, kind, cost and friend rule; a price group; set cards only for their friend.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore: plain .mjs helper
import { E, deck, ROOT, mos, board, mosjesOf, otherMosjes, inst } from './sets-load.mjs';

const card = (id: string) => deck.cards.find((c: any) => c.id === id);
/* id: [kind, subtype or energy, cost, onlyFriend / playWith, text]. Texts word for word from the plan; the Places say "your" since 2 Jan 2027 (own side only). */
const T = 'Tool · Gear';
const CARDS: Record<string, any[]> = {
  'draaitafels': ['piecie', T, 1, 'Gandoe', 'Attach to a Gandoe. When his attack rolls dice: 1 of those dice counts as a 6.'],
  'magicprompt': ['piecie', 'Gear', 1, 'Gandoe', 'Play only with a Gandoe in play. Search your deck for a card and put it into your hand. Shuffle your deck.'],
  'shadowboxen': ['energy', 'special', undefined, 'Gandoe', 'Attach only to a Gandoe. While this is attached to him: his attacks cost 1 Energy less and do 10 less damage.'],
  'knijpkat': ['piecie', T, 1, 'Michelle', 'Attach to a Michelle. At the end of your turn, remove 30 damage from her.'],
  'thuiszorg': ['snelle', undefined, 0, null, "Discard 1 card from your hand to play this. Your opponent's turn, after one of your Michelles takes damage from an attack: remove 60 damage from her."],
  'turblow': ['energy', 'special', undefined, 'Aad', 'Attach only to an Aad. This counts as 2 Energy.'],
  'terras-aad': ['place', undefined, undefined, null, "Attacks by your Aad do +20 for each tool attached to him."],
  'rugbybal': ['piecie', T, 1, 'Alyssa', "Attach to an Alyssa. When she attacks, also put 30 damage on one of your opponent's Mosjes on de Bank."],
  'rugby-training': ['place', undefined, undefined, null, "Your Alyssa takes 30 less damage from attacks."],
  'roast-boekje': ['piecie', 'Trick', 1, 'Binti', 'Play only with a Binti in play. Your opponent discards 2 random cards from their hand.'],
  'perfect-stepchart': ['energy', 'special', undefined, 'Chris', 'Attach only to a Chris. While this is attached to him: if every die in his attack roll is 4+, that attack does +60.'],
  'dancepad': ['piecie', T, 1, 'Chris', 'Attach to a Chris. Once during your turn, while he is your Active: draw 1.'],
  'late-night-clicks': ['energy', 'special', undefined, 'Cless', 'Attach only to a Cless. When you attach this: attach 1 Basic Energy from your discard pile to him.'],
  'night-vision': ['piecie', 'Gear', 0, 'West', "Play only with FPS West in play. Look at your opponent's hand. If FPS Coert is in play too: draw 1."],
  'de-cockpit': ['place', undefined, undefined, null, "Your Coert takes 30 less damage from attacks."],
  'jeffreys-plates': ['piecie', T, 1, 'Jeffrey', "Attach to a Jeffrey. His attacks do +60. He can't attack during the turn you attach this."],
  'punto-banco': ['place', undefined, undefined, null, "Once during your turn, if you have a Jeffrey in play, you may discard 1 card. If you do, draw 1."],
  'lucky-coin': ['snelle', undefined, 0, null, 'When one of your Jeffreys rolls dice for an attack: roll 1 of those dice again.'],
  'autoclicker': ['piecie', T, 1, 'Jeffrey', "Attach to a Jeffrey. His attacks don't discard Energy from him."],
  'silverstone': ['place', undefined, undefined, null, "Attacks by your Chris, Cless, West, Gandoe or Ronald do +30."],
  'zwoele-ming-power': ['piecie', 'Trick', 0, 'Ming', 'Play only with a Ming in play. Search your deck for a Place, show it and put it into your hand. Shuffle your deck.'],
  'obby-keuken': ['place', undefined, undefined, null, "Your Ronald takes 30 less damage from attacks."],
  'grip-schoenen': ['piecie', T, 0, 'West', 'Attach to a West. His retreat costs 0.'],
  'de-daken': ['place', undefined, undefined, null, "Attacks by your West do +30."],
  'racestuur': ['piecie', T, 1, 'West', 'Attach to a West. His attacks do +30.'],
  'track-highscore': ['piecie', 'Trick', 0, 'West', 'Play only with a West in play. Draw 1.'],
  'circuit-zandvoort': ['place', undefined, undefined, null, "During your turn, you may switch your Active with one of your Mosjes on de Bank for free, as often as you like, if one of the two is a West."],
  'youris-beta': ['piecie', T, 1, 'Youri', 'Attach to a Youri. When he moves from de Bank to Active: draw 1 (once per turn).'],
  'youris-woonkamer': ['place', undefined, undefined, null, "When your Youri moved from de Bank to Active this turn: his attacks do +30."],
  'perron': ['place', undefined, undefined, null, "At the start of your turn, remove 30 damage from your Active."],
  'glute-day': ['piecie', T, 1, 'Cless', 'Attach to a Cless. He gets +40 HP.'],
  'kanji-flashcards': ['snelle', undefined, 0, null, 'When your opponent plays a Piecie: if you have a Cless in play, draw 1.'],
  'homeschool': ['place', undefined, undefined, null, "Once during your turn, if you have a Cless in play, you may look at the top card of your deck. You may put it on the bottom."],
  'tezloezoe': ['piecie', T, 1, 'Coert', 'Attach to a Coert. When you attach this: attach up to 2 Basic Energy from your discard pile to him.'],
  'toploader': ['piecie', T, 1, 'Coert', "Attach to a Coert. Your opponent's Piecies can't put damage on him."],
  'pre-order-market': ['place', undefined, undefined, null, "When you attach a tool to a Coert: draw 1."],
  'boosterpackkie': ['piecie', 'Trick', 1, 'Coert', 'Play only with a Coert in play. Show the top 3 cards of your deck. Your Active\'s attacks do +30 this turn for each Mosje or Special Energy among them. Put them on the bottom of your deck.'],
  'senor-wests-sombrero': ['piecie', T, 1, 'West', 'Attach to a West. He takes 30 less damage from attacks. At the end of your turn: remove 20 damage from him.'],
  'those-eyelashes-tho': ['snelle', undefined, 1, null, 'When your opponent plays a Snelle: if you have a West in play, cancel it.'],
  'gekke-vogels': ['piecie', 'Tool · Pet', 0, 'Jisca', 'Attach to a Jisca. Her retreat costs 0.'],
  'a-mili': ['piecie', 'Trick', 0, null, 'Roll 1 die for your Active. 1–2: put 10 damage on it. 3–6: its attacks do +60 this turn.'],
  'straffoe': ['piecie', 'Substance', 0, null, 'Roll 1 die. 1–3: put 10 damage on your Active. 4–6: remove 40 damage from one of your Mosjes.'],   // 20 Dec: Doorroken
  'frenssen': ['snelle', undefined, 1, null, 'When your opponent plays Jensen!: cancel it.'],
  'blensen': ['snelle', undefined, 1, null, 'When your opponent plays Frenssen!: cancel it. If a Jensen! was played this turn, this costs 0.'],
  'bijna-welloe': ['snelle', undefined, 0, null, "Your opponent's turn, after an attack leaves one of your Mosjes with 30 HP or less: remove 60 damage from it."],
  'dubbele-temminks': ['snelle', undefined, 2, null, 'When you play a Piecie that is not a tool: its effect happens twice.'],
  'gevalletje-klakkeloos': ['snelle', undefined, 1, null, 'When your opponent plays a Piecie that makes them draw cards: you draw the same number.'],
  'obby-1': ['place', undefined, undefined, null, "Attacks by your West, Ronald or Gandoe do +30."],
  'obby-2': ['place', undefined, undefined, null, "Your Chris or Gandoe takes 30 less damage from attacks."],
  'minimap': ['piecie', 'Tool · Gear', 0, ['Coert', 'West'], "Attach to FPS Coert or FPS West. Once during your turn: look at the top card of your deck. You may put it on the bottom."],
  'blaze-grenade': ['snelle', undefined, 0, null, "When an opponent's Mosje attacks one of your Digital Mosjes: it takes 60 less damage from that attack."]
};
/* id: [type, HP, retreat, friend, ability?, attacks as [name, cost, damage]] */
const MOSJES: Record<string, any[]> = {
  'alyssa-fissa-fissa': ['Physical', 110, 1, 'Alyssa', true, [['Feestje', 'P', 20], ['Tot De Ochtend', 'P**', 90]]],
  'azn-cless-wild-card': ['Physical', 100, 1, 'Cless', false, [['Benchpress', 'P', 20], ['Wild Card', 'P**', '30×']]],
  'cless-teacher': ['Creative', 90, 1, 'Cless', true, [['Overhoren', 'C', 10], ['Proefwerk', 'C**', '50+']]],
  'martin-senor-west': ['Physical', 100, 1, 'West', true, [['¡Arriba!', 'P*', 40]]],
  'fps-west': ['Digital', 120, 1, 'West', true, [['Flank', 'D*', 40], ['Rush A', 'D**', 60]]],
  'jisca-maestro': ['Creative', 110, 1, 'Jisca', true, [['Dirigeren', 'C*', 30], ['Crescendo', 'C**', '50+']]],
  'coert-kasteluck': ['Physical', 100, 2, 'Coert', true, [['Lucky Pull', 'P*', 60]]]
};
const WEAK: any = { Physical: 'Creative', Digital: 'Physical', Creative: 'Digital' };

describe('Sets plan (9 Dec): the cards', () => {
  it('7 new Mosjes and 51 new cards, 150 in all; Bagga of Greed is not built', () => {
    expect(Object.keys(MOSJES)).toHaveLength(7);
    expect(Object.keys(CARDS)).toHaveLength(51);   // since 30 Dec Glute Day stands here for ChestPress, which is for every Physical Mosje now (kits/077)
    expect(deck.cards.filter((c: any) => !c.altOf)).toHaveLength(170);   // + the FPS duo (30 Dec), + Glute Day (30 Dec), + Firewall (19 Dec), + Affoe (20 Dec); numbers #1-#157, no gaps
    expect(deck.cards.some((c: any) => /bagga/i.test(c.id + c.name))).toBe(false);
  });
  it.each(Object.keys(CARDS))('%s: approved text, kind, cost and friend rule', (id) => {
    const [kind, sub, cost, friend, text] = CARDS[id], c = card(id);
    expect(c, id).toBeTruthy();
    expect(c.kind).toBe(kind);
    expect(c.text).toBe(text);
    if (kind === 'piecie') { expect(c.subtype).toBe(sub); expect(c.cost).toBe(cost); }
    if (kind === 'energy') { expect(c.energy).toBe('special'); expect(c.fans).toBe(friend); expect(c.limit).toBe(2); }
    if (kind === 'snelle') expect(c.cost).toBe(cost);
    const isTool = /^Tool/.test(c.subtype || '');
    if (isTool || kind === 'energy') expect(c.onlyFriend).toEqual([].concat(friend as any));
    else if (friend) expect(c.playWith).toEqual(Array.isArray(friend) ? friend : [friend]);
    else { expect(c.onlyFriend).toBeUndefined(); expect(c.playWith).toBeUndefined(); }
    expect(typeof c.number).toBe('number');
    if (kind === 'piecie') expect(E.PIECIES[id], id).toBeTruthy();
  });
  it.each(Object.keys(MOSJES))('%s: HP, type, weakness (+20 triangle), retreat, friend tag and attacks', (id) => {
    const [type, hp, retreat, friend, ability, atks] = MOSJES[id], c = card(id);
    expect([c.kind, c.type, c.hp, c.weakness, c.retreat, c.friend]).toEqual(['mosje', type, hp, WEAK[type], retreat, friend]);
    expect(!!c.ability).toBe(ability);
    expect(c.attacks.map((a: any) => [a.name, a.cost.join('').replace(/\*/g, '*'), a.damage])).toEqual(atks);
    expect(fs.existsSync(path.resolve(ROOT, '../..', c.art)), c.art).toBe(true);
  });
  it('art: every new card has its art file (Midjourney, 9 Dec); Tezloezoe and Lucky Cóin from the handover', () => {
    Object.keys(CARDS).forEach((id) => {
      const c = card(id);
      expect(fs.existsSync(path.resolve(ROOT, '../..', c.art)), id + ' ' + c.art).toBe(true);
    });
    expect(card('tezloezoe').art).toBe('assets/place-art/Place Tesla.jpeg');
    expect(card('lucky-coin').art).toBe('assets/snelle-art/Lucky Coin.jpeg');
  });
  it('Dubbele Temmings: max 1 per deck; Straffoe and Turblow are substance cards; Dobbeltje is not (Gandalf, 19 Dec)', () => {
    expect(card('dubbele-temminks').limit).toBe(1);
    ['straffoe', 'turblow'].forEach((id) => expect(card(id).substance, id).toBe(true));
    expect(card('a-mili').substance).toBeFalsy();
    expect(card('a-mili').subtype).toBe('Trick');
  });
  it('every new card has a price group: Mosjes rare, cost 0 Common, cost 1 Uncommon, Places and Special Energy Uncommon', () => {
    const packs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/packs.json'), 'utf8'));
    Object.keys(MOSJES).forEach((id) => expect(packs.rarity[id]).toBe('rare'));
    const KEPT = ['magicprompt', 'boosterpackkie', 'thuiszorg', 'grip-schoenen', 'gekke-vogels', 'blaze-grenade'];   // their cost changed (24 and 25 Dec, 2 Jan), not their price group
    Object.keys(CARDS).filter((id) => !KEPT.includes(id)).forEach((id) => {
      const c = card(id), want = c.kind === 'place' || c.kind === 'energy' ? 'uncommon' : ['common', 'uncommon', 'rare'][c.cost];
      expect(packs.rarity[id], id).toBe(want);
    });
  });
  it('every new card has a card value (js/market/card-values.js)', () => {
    const g: any = { window: {} };
    new Function('window', fs.readFileSync(path.join(ROOT, 'js/market/card-values.js'), 'utf8'))(g.window);
    [...Object.keys(CARDS), ...Object.keys(MOSJES)].forEach((id) => expect(g.window.MosjesCardValues[id], id).toBeTruthy());
  });
});

describe('Sets plan (9 Dec): set cards work only for their friend', () => {
  const tools = Object.keys(CARDS).filter((id) => card(id).onlyFriend && !card(id).onlyId);   // onlyId (Minimap): one Mosje's own card, tested in kits/
  it.each(tools)('%s goes only onto that friend: every one of their Mosjes, nobody else', (id) => {
    const who = card(id).onlyFriend;
    expect(mosjesOf(who).length).toBeGreaterThan(0);
    mosjesOf(who).forEach((m: string) => expect(E.friendFits(mos(m), inst(id)), m).toBe(true));
    otherMosjes(who).forEach((m: string) => expect(E.friendFits(mos(m), inst(id)), m).toBe(false));
  });
  it.each(tools)('%s can be played or attached only with a Mosje of that friend', (id) => {
    const who = card(id).onlyFriend, kind = card(id).kind;
    const other = otherMosjes(who).find((m: string) => m !== 'jeffrey-strongman');
    const no = board({ active: mos(other, ['P', 'P']), hand: [id] }, { active: mos('jeffrey-strongman') });
    expect(E.playInfo(no, 0, no.players[0].hand[0]).ok).toBe(false);
    mosjesOf(who).forEach((m: string) => {
      const yes = board({ active: mos(m, ['P', 'P']), bench: [mos(other)], hand: [id] }, { active: mos('jeffrey-strongman') });
      const info = E.playInfo(yes, 0, yes.players[0].hand[0]);
      expect(info.ok, m).toBe(true);
      expect(info.targets, m).toEqual([yes.players[0].active.uid]);
      expect(info.kind).toBe(kind === 'energy' ? 'attach' : 'piecie');
    });
  });
  const playWith = Object.keys(CARDS).filter((id) => card(id).playWith && !card(id).playWithId);
  it.each(playWith)('%s: "Play only with ... in play", for every Mosje of that friend', (id) => {
    const need = card(id).playWith;
    const other = otherMosjes(need)[0];
    const no = board({ active: mos(other, ['P', 'P']), hand: [id] }, { active: mos('jeffrey-strongman'), hand: ['energy-physical', 'energy-physical'] });
    expect(E.playInfo(no, 0, no.players[0].hand[0]).reason).toMatch(/^Play only with/);
    need.forEach((f: string, i: number) => mosjesOf([f]).forEach((m: string) => {
      const rest = need.filter((_: string, j: number) => j !== i).map((g: string) => mos(mosjesOf([g])[0]));
      const yes = board({ active: mos(m, ['P', 'P']), bench: rest, hand: [id] }, { active: mos('jeffrey-strongman'), bench: [mos('ming-natural')], hand: ['energy-physical', 'energy-physical'] });
      expect(E.playInfo(yes, 0, yes.players[0].hand[0]).ok, m).toBe(true);
    }));
  });
  it('a West includes Martin, The Precision Driver and Martin, Señor West and FPS West; a Gandoe includes DJ 80/20; a Michelle includes Tuk', () => {
    expect(mosjesOf(['West']).filter((id: string) => !mos(id).altOf && !id.endsWith('-alt')).sort()).toEqual(['fps-west', 'martin-precision-driver', 'martin-senor-west', 'parkour-west']);
    expect(mosjesOf(['Gandoe'])).toContain('dj-8020');
    expect(mosjesOf(['Michelle'])).toContain('tuk-healing-spirit');
  });
});
