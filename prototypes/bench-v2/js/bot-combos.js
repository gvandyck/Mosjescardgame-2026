/* Bench v2 bot: the combo guide (Gandalf, 1 Jan 2027: "we need to make a chain list, combos guide for the bots to adhere/use to play
   smarter"). Data only. bot-lines.js turns a combo into moves, bot-think.js plays it out in its head and picks it when it wins most.
   Add a combo here and the bot can play it; docs/proto-bench-v2/COMBO-GUIDE.md is made from this list (tools/bot-lab/guide.cjs).

   lines: the moves in order. A step is:
     card:<id>        play, attach or put down this card from the hand ("a|b" = either one)
     boosts           1, 2 or 3 of the boosts in hand (te-hard-gaan, sleutelpuntje, a-mili, super-saiyan-mos, fles-fireman)
     cheap            every other Piecie in hand that costs nothing
     ability:<key>    press this ability; retreat:<id> = switch to this Mosje ("any" = each one); attack / attack:<name> = attack
   "?" after a step: skip it when it can't be done. Without it the combo waits until the step can be done. */
(function (B) {
  'use strict';
  B.COMBOS = [
    { id: 'boost-stack', name: 'Boost for a Knock Out', cards: ['te-hard-gaan', 'sleutelpuntje', 'a-mili', 'super-saiyan-mos'],
      how: 'Keep the boosts in hand. Play as many as it takes in the turn they make the Knock Out.', lines: [['boosts', 'attack']] },
    { id: 'attack-twice', name: 'Attack twice', cards: ['rebouleh', 'blikje-monsteros', 'te-hard-gaan', 'sleutelpuntje', 'super-saiyan-mos'],
      how: 'A boost lasts the whole turn, so it counts for both attacks. Drink first, then boost, then hit twice.',
      lines: [['card:rebouleh|blikje-monsteros', 'boosts', 'attack', 'attack?'], ['card:rebouleh|blikje-monsteros', 'attack', 'attack?']] },
    { id: 'pull-up', name: 'Pull up and Knock Out', cards: ['minimap', 'te-hard-gaan', 'sleutelpuntje', 'super-saiyan-mos'],
      how: 'Minimap brings a weak Mosje up from their Bank. A boost finishes it.', lines: [['card:minimap', 'boosts?', 'attack']] },
    { id: 'spread-finish', name: 'Spread and finish', cards: ['kleine-taks', 'dikke-taks', 'fps-coert', 'binti-sharp-tongue', 'warm-kannetje-melk', 'harde-didde'],
      how: 'Bring a Mosje down to 20 HP or less, then Harde Didde takes it out. No attack needed, so the attack can hit another one.',
      lines: [['card:kleine-taks|dikke-taks|warm-kannetje-melk', 'card:harde-didde', 'attack?'], ['ability:headshot|binti-brandt', 'card:harde-didde', 'attack?'],
        ['card:kleine-taks|dikke-taks', 'ability:headshot|binti-brandt', 'attack?'], ['ability:headshot|binti-brandt', 'boosts', 'attack']] },
    { id: 'gandoe-michelle', name: 'Gandoe and Michelle', cards: ['gandoe-destroyer', 'michelle-iron-tuk', 'boxing-gloves', 'shadowboxen', 'de-box'],
      how: 'Michelle on de Bank shields Gandoe. Shadowboxen and De Box boost him: Gekke highkick for 90 + 30 + 60 = 180. Boxing Gloves protect him after he attacks.',
      lines: [['card:de-box|eendjes-voeren|gym?', 'card:shadowboxen', 'card:boxing-gloves?', 'attack']] },
    { id: 'coert-west', name: 'Coert and West', cards: ['fps-coert', 'fps-west', 'yoke-pedals', 'racestuur', 'minimap'],
      how: 'FPS West hits harder with a Coert in play, and Headshot with a West. Put the partner down first.',
      lines: [['card:fps-west|parkour-west|martin-senor-west', 'ability:headshot', 'attack?'], ['card:fps-coert|coert-tech-savant|coert-kasteluck|flightsim-coert', 'attack'], ['card:yoke-pedals|racestuur', 'boosts?', 'attack']] },
    { id: 'ronald-cook', name: 'Ronald the cook', cards: ['ronald-master-chef', 'koksmes', 'fles-fireman', 'ronald-kip', 'ronnies-kitchen'],
      how: 'Fles Fireman and Koksmes in one turn: Koekenpan Klap for 160. Ronnie’s Kitchen first when he needs the heal.',
      lines: [['card:koksmes', 'card:fles-fireman', 'attack'], ['card:ronnies-kitchen', 'ability:even-prepjes?', 'card:ronald-kip|kannetje-melk', 'attack?'], ['ability:even-prepjes', 'card:ronald-kip|kannetje-melk', 'attack?']] },
    { id: 'jeffrey-tools', name: 'Jeffrey’s tools', cards: ['jeffrey-strongman', 'jeffreys-plates', 'boxing-gloves', 'koksmes'],
      how: 'The Strongman gets his 2 tools for free. Load him on de Bank, then bring him up.',
      lines: [['card:jeffreys-plates', 'card:boxing-gloves?', 'card:koksmes?', 'endTurn'], ['card:jeffreys-plates|boxing-gloves|koksmes', 'retreat:any', 'attack']] },
    { id: 'ming-places', name: 'Ming and his Places', cards: ['ming-natural', 'zwoele-ming-power', 'het-podium', 'perron'],
      how: 'His big attack does +40 in a turn you played a Place. Play one Place a turn and keep the next in hand.',
      lines: [['card:zwoele-ming-power', 'place', 'attack'], ['place', 'boosts?', 'attack'], ['retreat:ming-natural', 'place', 'attack']] },
    { id: 'jisca-crescendo', name: 'Jisca’s Crescendo', cards: ['jisca-maestro', 'te-hard-gaan', 'sleutelpuntje', 'a-mili'],
      how: '+10 for each Piecie played this turn, up to +40. Save the free Piecies and play them all when she attacks.',
      lines: [['cheap', 'boosts?', 'attack:Crescendo'], ['retreat:jisca-maestro', 'cheap', 'boosts?', 'attack:Crescendo']] },
    { id: 'aad-toolbox', name: 'Aad’s toolbox', cards: ['aad-master-key', 'turblow', 'terras-aad', 'malibu-cola'],
      how: 'Turblow counts as 2 Energy, so he attacks a turn sooner. His ability fetches a tool. Each tool on him is +20 with Terras Aad.', lines: [['card:turblow', 'ability:sleuteltje?', 'card:terras-aad?', 'attack'], ['ability:sleuteltje', 'card:terras-aad', 'attack']] },
    { id: 'energy-loop', name: 'Energy loop', cards: ['cless-grinder', 'coert-tech-savant', 'tezloezoe', 'late-night-clicks'],
      how: 'Pay for Piecies with Energy, then take it back from the Welloe pile with Grinden, Aloha Tech Support or Tezloezoe.',
      lines: [['card:super-saiyan-mos|kleine-taks|pot-of-weed', 'card:tezloezoe|late-night-clicks', 'attack'], ['card:super-saiyan-mos|kleine-taks|pot-of-weed', 'attack:Grinden|Aloha Tech Support']] },
    { id: 'sure-dice', name: 'Sure dice', cards: ['dj-8020', 'draaitafels', 'lucky-coin', 'a-mili', 'perfect-stepchart'],
      how: 'Draaitafels makes one die of a Gandoe a 6. Roll Dobbeltje first, then the dice count for more.',
      lines: [['card:draaitafels', 'boosts?', 'attack'], ['card:perfect-stepchart', 'boosts?', 'attack']] },
    { id: 'double-dose', name: 'Double the Substance', cards: ['dubbele-dosis', 'sleutelpuntje', 'te-hard-gaan', 'rebouleh', 'blikje-monsteros', 'pot-of-weed'],
      how: 'Dubbele Dosis first, then the Substance: Sloepoe for +120, an energy drink for 3 attacks, or Pot of Weed for 6 cards.',
      lines: [['card:dubbele-dosis', 'card:sleutelpuntje|te-hard-gaan', 'boosts?', 'attack'], ['card:dubbele-dosis', 'card:rebouleh|blikje-monsteros', 'boosts?', 'attack', 'attack?', 'attack?'],
        ['card:dubbele-dosis', 'card:pot-of-weed|dikke-jonko|tikker', 'attack?']] },
    { id: 'god-pack', name: 'God pack', cards: ['chris-widestance', 'boosterpackkie', 'coert-kasteluck'],
      how: 'Put Mosjes on top of the deck with Stepchart, then Boosterpekkie does +30 for each one shown.',
      lines: [['ability:stepchart', 'card:boosterpackkie', 'attack'], ['card:boosterpackkie', 'boosts?', 'attack']] },
    { id: 'two-youris', name: 'Two Youris', cards: ['youri-speedrunner', 'youris-woonkamer', 'arcade', 'hawaiishirt'],
      how: 'Swap the two Youris each turn. The one that moves up hits for +30, the one on de Bank draws a card.',
      lines: [['card:arcade|youris-woonkamer?', 'retreat:youri-speedrunner', 'boosts?', 'attack']] },
    { id: 'hurt-alyssa', name: 'Hurt Alyssa', cards: ['alyssa-bulldozer', 'te-hard-gaan', 'a-mili', 'malibu-cola'],
      how: 'With 50 damage on her, Charge! does +40. Don’t heal her then: hit with her.', lines: [['retreat:alyssa-bulldozer', 'boosts?', 'attack:Charge!'], ['card:malibu-cola', 'attack:Charge!']] },
    { id: 'eat-and-switch', name: 'Eat and switch', cards: ['texas-pizza', 'tikker', 'hawaiishirt', 'circuit-zandvoort'],
      how: 'Texas Pizza heals the Active, but he can’t attack this turn. Switch to a fresh Mosje and attack with that one.',
      lines: [['card:texas-pizza|tikker', 'retreat:any', 'attack'], ['retreat:any', 'boosts?', 'attack']] },
    { id: 'lock', name: 'Lock their Active', cards: ['martin-senor-west', 'warm-kannetje-melk', 'ronald-dr-phill-osoof', 'bong-hit-demolition', 'parkour-west'],
      how: 'Stop their Active for a turn while you build up. Not when you can Knock it Out anyway.',
      lines: [['ability:ole', 'attack?'], ['card:warm-kannetje-melk', 'attack?'], ['card:bong-hit-demolition', 'attack:Ongevraagd Advies'], ['ability:alle-daken', 'attack?']] },
    { id: 'fortress', name: 'Fortress', cards: ['coerts-bong', 'tony', 'de-cockpit', 'bowie-stormey', 'laat-me-chillen', 'tuk-healing-spirit'],
      how: 'Stack what cuts damage on one Mosje, and let Tuk heal the rest.', lines: [['card:tony|bowie-stormey|viannapoes|katten-vogels|mings-daggoe', 'card:laat-me-chillen?', 'attack?'], ['card:coerts-bong', 'card:de-cockpit?', 'attack?']] },
    { id: 'twice-the-piecie', name: 'Twice the Piecie', cards: ['dubbele-temminks', 'dikke-taks', 'kleine-taks', 'pot-of-weed', 'super-saiyan-mos'],
      how: 'With Dubbele Temmings in hand the next big Piecie works twice: 100 on each of their Mosjes, or draw 6.', lines: [['card:dikke-taks|kleine-taks|pot-of-weed|super-saiyan-mos', 'attack?']], holds: 'dubbele-temminks' },
    { id: 'taks-again', name: 'One more Taks', cards: ['tempiecie', 'dikke-taks', 'kleine-taks', 'pot-of-weed', 'super-saiyan-mos'],
      how: 'Play the strong Piecie, take it back from the discard pile with TemPiecie, and play it again in the same turn.',
      lines: [['card:dikke-taks|kleine-taks|pot-of-weed|super-saiyan-mos', 'card:tempiecie', 'card:dikke-taks|kleine-taks|pot-of-weed|super-saiyan-mos?', 'attack?'], ['card:tempiecie', 'card:dikke-taks|kleine-taks|pot-of-weed|super-saiyan-mos?', 'attack?']], holds: 'tempiecie' }
  ];
})(globalThis.MosjesBot = globalThis.MosjesBot || {});
