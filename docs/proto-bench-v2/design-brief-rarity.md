# Brief for Claude Design: showing rarity (and holo) on MOSJES cards

*Paste everything below the line into a new Claude Design chat. Attach the screenshots listed at the end.*

---

Hi! I'm Gandalf, designer of MOSJES, a trading card game about my friend group (Pokémon-style: Mosjes with named attacks, Energy, Piecies, Places, Snelle). I'm playtesting a web prototype and want to settle the **final card design for rarity** before my developer builds it. I'd like to brainstorm with you and end with one design I can hand over.

**My design system** (tokens, card component, board tiles, Midnight Glass look): https://claude.ai/artifact/YHFGVgMC6osn6Zmdp6xjYH. Please design within it: same card frame, fonts (Sora + DM Sans) and colours.

**How rarity works in the game now (decided):**
- Three rarities, Pokémon style:
  - ● **Common**: the 3 Basic Energies, Kannetje Melk, Kleine Taks, Rebouleh, Kan het?!
  - ◆ **Uncommon**: Ronald Kip, Dikke Jonko, Varkenspootjes, Te Hard Gaan, Bowie & Stormey, The Protector, Ff Haaltje Nemen, Gym, Arcade, Bank Chilling
  - ★ **Rare**: the 8 Mosjes (Gandoe, Coert, Binti, Youri, Jeffrey, Michelle, Alyssa, Ronald)
- **Holo is not a rarity but a finish:** ANY card (an Energy too) can come out as a shiny holo copy. In a booster only the last card can be holo (1 in 3 packs).
- Booster: 5 cards, revealed lowest first: Common, Common, Common, 50% Common / 50% Uncommon, 50% Uncommon / 50% Rare.

**The problem:** the card face itself shows **no rarity at all**. A Common Kleine Taks and a Rare Gandoe have the same frame, border and no symbol. Rarity only appears *around* the card: a tag under it in the pack opening, a soft gold glow on a face-down Rare, the Collection viewer. In a game, holding a card, you can't tell how rare it is. Holo copies DO look different (animated rainbow foil, a light sweep, glints, tilt toward the pointer), and that part I like.

**What I'd like from you:**
1. 3–4 directions for showing rarity **on the card face**, e.g. a small symbol in a corner like Pokémon, a frame/border treatment per tier, a coloured name bar, or something more MOSJES-specific. Show each on the same three cards: a Common (Kleine Taks), an Uncommon (Te Hard Gaan) and a Rare (Gandoe, The Cloude Wizard).
2. How a **holo copy** should look in each direction at rest (not hovered), so it's obvious it's shiny, and whether holo should also get its own mark (✦?).
3. Constraints: it has to stay readable at hand size on a phone (about 88 px wide) and on the board tiles; it must also work **printed** (this becomes a physical card game), so no meaning that depends only on animation; keep it subtle enough that the art stays the hero.
4. Your recommendation, and a picker for me to choose.

Ask me questions where something is unclear. Please don't change the rules or the card list; only the visuals.

---

**Attach:** a pack haul screenshot (cards with their rarity tags), a holo card (e.g. the holo Binti/Arcade shots), and the Store's drop-rate panel. They're in `C:\tmp\bench-flow\` (`packs-desktop-row-big.png`, `holo-rest-1.png`, `holo-any-card.png`, `store-odds-new.png`).
