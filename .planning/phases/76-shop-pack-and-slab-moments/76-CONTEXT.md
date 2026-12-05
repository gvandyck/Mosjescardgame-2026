# Phase 76: Shop, Pack and Slab Moments - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning

<domain>
## Phase Boundary

The Bench v2 prototype (`prototypes/bench-v2/`) gets bold, choreographed "happening" moments outside battle, using the Phase 75 motion rules:

1. Opening a pack: a build-up before a big card flips, scaled by rarity.
2. Grading a card: four score bars, then a slot-machine roll for the grade, a GEM MINT 10 slam and an Obby grail finale.
3. Sealing a card into a slab: it slides in, the case snaps shut, the label drops in and a shine sweeps across. "Put in vault" flies the slab into the Slab Vault.
4. Buying a pack: a small moment.
5. A final look-and-motion check of every page at phone and desktop size.

No new features, no change to rules, odds, grades, prices, the card face, finishes or colour values. Bench v2 never deploys.

</domain>

<decisions>
## Implementation Decisions

### Pack opening build-up (existing rip / deal / flip in `js/app/rip.js`, `js/app/reveal.js`, `js/app/packs.js` stay as they are)
- **D-01:** Before a big card flips, it **shakes harder and harder, light rays spin up behind it in its rarity colour, then a white screen flash, then the flip**. About 1.5 s for the top tier. No staged FIFA-style build-up.
- **D-02:** **The build-up escalates in 3 steps:**
  - Common (and anything below Rare): a quick flip, as now.
  - Rare / Holo: glow, then shake, then flip, plus short rays.
  - Confetti, the rarest: everything, with a bigger flash and longer rays.

  The colour must match the existing face-down hint glow (`data/packs.json` `booster.hintGlow`), so the tease and the payoff agree.
- **D-03:** **Tap to skip ends only this card's build-up and shows the card.** The next big card still gets its moment. The existing "flip all" button keeps working as it does now.
- **D-04:** **The Pack haul summary stays as it is.** No spotlight.

### Grade reveal (`js/app/slabs.js` `startSeal` / `resultView`; today a 1.8 s number flicker, `ROLL_MS`)
- **D-05:** The reveal has two stages:
  1. **Score bars.** The four scores (centering, corners, surface, print) fill as bars one at a time.
  2. **Slot roll.** The big grade number spins like a slot machine, slows down and lands.

  When it lands, the lowest bar lights up, because the lowest score sets the grade (the existing rule in `js/app/copies.js`). The grade itself is decided before the animation starts (`seal()`); the animation only plays it back.
- **D-06:** **The size of the landing depends on the grade:**
  - 10: a huge tilted "GEM MINT 10" stamp slams across the screen, KO-style (Phase 75 `fx-ko` as the model), with a screen shake, a rainbow burst ring (`--foil-rainbow`), a white flash and a long buzz.
  - 9: a smaller slam.
  - 1 to 8: the number just lands.
- **D-07:** **The Obby grail** (a Confetti copy that grades 10) gets **its own finale after the GEM MINT slam**: the label turns Obby red, the Obby mark stamps on and "OBBY GRAIL" slams in. Rarest = loudest. Obby red is allowed here because this is outside battle (it's a fill, never small text).
- **D-08:** The whole grading moment (bars, roll, slam) takes **about 4 s and is tap-to-skip**. A tap jumps to the result. The result text and buttons show after it.

### Card into the slab
- **D-09:** **Seal first, then grade.** Order:
  1. The card slides into the open clear case.
  2. The case snaps shut.
  3. The label drops in.
  4. The shine sweeps across.
  5. The bars and the slot roll play on the label (D-05).

  This keeps today's flow (the slab with a "?" label, then the grade).
- **D-10:** All four sealing parts are in:
  - the card slides down into the open case and settles with a small bounce;
  - the case snaps shut with a "thunk" (a quick scale pop) and a short buzz;
  - the white grade label drops into its slot with a small wobble;
  - one bright diagonal shine crosses the plastic once.

  The sealing time is part of the roughly 4 s total (D-08), or just ahead of it. The planner splits the time, and the whole moment stays tap-to-skip.
- **D-11:** **"Put in vault" makes the slab shrink and fly to its place in the Slab Vault grid,** and the grid pops it in. About 700 ms. This replaces the Phase 75 depth slide for this one transition.

- **D-16 (Gandalf, 5 Dec, after plan check):** The label is about 30 px tall on a phone, too small for bars. So **the big grade number rolls on the label itself, and the four score bars fill in a strip directly under the slab** (this refines D-09 step 5). **After the moment, the bars stay on the result screen as a static report**, with the lowest (grade-setting) bar marked, so the screen doesn't jump.

### Buying a pack (Claude's discretion, kept small)
- **D-12:** A short moment, about 800 ms: coins fly off the coin counter, then the pack drops in with a squash before the rip screen. No more than that.

### Settings, skip and haptics
- **D-13:** **Animations Off and reduced motion skip ALL the new Phase 76 moments** (rare build-up, bars + roll, GEM MINT/grail slam, sealing, fly to the vault, buying) and show the result at once: the grade, the card and the coins. **The existing pack rip, deal, flip and holo stay outside the Off setting** (Phase 75 D-11, unchanged).
- **D-14:** Phase 75 carries forward:
  - motion tokens: durations are always `calc(var(--dur-x) * var(--fx-k))`, and JS reads them via `UI.fxMs`; new tokens go into `mosjes-ui.css` `:root`;
  - transform and opacity only in keyframes;
  - every keyframe has a `prefers-reduced-motion` override;
  - no blur on cards;
  - Sora / DM Sans only;
  - haptics on the big moments through the existing vibrate helper in `js/ui/fx-settings.js` (rare flip, GEM MINT, grail, case snap);
  - tests never wait on animation timing (Playwright defaults to Off; specs turn moments on and step them with hold/skip hooks).

### Final page check
- **D-15:** Check every page (Login, Dashboard, Collection, Store, packs, Slab Vault and slab detail, battle) at phone size (about 395 px) and desktop (≥ 1100 px). **Fix small things** (overflow, alignment, a missing reduced-motion override, text that doesn't fit). **List anything bigger** for Gandalf to decide. Don't change it without him.

### Claude's Discretion
- The exact buying moment (D-12), within about 800 ms.
- How the ~4 s is split between sealing, bars, roll and slam.
- Whether the outside-battle moments reuse the battle effects queue (`js/ui/fx-queue.js`) or a small shell-side runner (like `ShellFx` in `js/app/transitions.js`). Either way they run on timers, never on `animationend`.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Design and motion rules
- `docs/design/FRONTEND-AESTHETICS.md`: the Bench v2 look-and-motion guide (motion table, rules, checklist).
- `docs/design/styleguide/README.md`: Midnight Glass, the locked UI.
- `docs/design/card-face-final/HANDOFF.md`: the card face, FINAL. Don't restyle it.
- `prototypes/bench-v2/css/mosjes-ui.css` `:root`: tokens, including the Phase 75 motion tokens.

### Prior phase
- `.planning/phases/75-battle-motion-and-depth-midnight-glass/75-CONTEXT.md`: the Phase 75 decisions (D-08 timer queue, D-11 packs outside Off, haptics).
- `docs/proto-bench-v2/STATUS.md`: the prototype's status and its Motion section.

### Collecting rules (don't change them)
- `prototypes/bench-v2/js/app/slabs.js` header comment: Gandalf's slab rules (29–30 Nov): 400 coins, grades 1 to 10, the grade is the lowest of four scores, the secret grade, the grail.
- `prototypes/bench-v2/js/app/copies.js`: grade odds and scores.
- `prototypes/bench-v2/data/packs.json` (`booster.hintGlow`): rarity and finish glow colours.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `js/ui/fx-settings.js`: `UI.fxBaseK()` / `UI.fxMs()` / `--fx-k` on the root, the Animations setting and the vibrate helper.
- `js/app/transitions.js` (ShellFx): screen-change slides and the red wipe, with the `ShellFx.hold` / `step` test hooks. This is the model for a shell-side moment runner.
- `css/fx-ko.css`: the KNOCK OUT slam and shake, the model for the GEM MINT / grail slams. Remember the 75 fix: big words must fit at 395 px (the `textFits` helper in `tests/proto-bench-v2/fx-helpers.js`).
- `css/fx-card.css`: the bold burst ring (5 Dec), reusable for the GEM MINT ring in rainbow.
- `css/screens/slabs.css`: `slabdrop`, `slab-roll`, `slab-shine`, and the `.reveal-stage .burst` / `.ten` classes.
- `js/app/reveal.js`: `flip(stage, i)`, the `T` timings and the face-down `glowOf`. The build-up hooks in before `flip`.

### Established Patterns
- The pages render with `innerHTML`. Moments start after the render by adding classes, never by animating elements that are about to be replaced.
- `reveal.js` / `rip.js` / `slabs.js` check `prefers-reduced-motion` themselves (`RM()`).
- Tests: vitest `tests/proto-bench-v2/motion.test.ts` (keyframe rules: no animation shorthand in Off overrides, a reduced-motion block per file); Playwright `tests/proto-bench-v2/*.spec.js`.

### Integration Points
- `slabs.js` `startSeal` (today a `setInterval` flicker over `ROLL_MS`) and `resultView` (the drop class, the `.ten` burst).
- `packs.js` / `reveal.js` flip path for big cards.
- `store.js` buy handler (line ~187): `Store.buy`, then `Shell.go('packs')`.
- "Put in vault" (`data-do=view`), then `Shell.go('slabs')`, the vault grid `slabTile`.

</code_context>

<specifics>
## Specific Ideas

From the web research (5 Dec):
- **Pokémon TCG Pocket:** light bursts out on a rare.
- **Overwatch:** the box shakes for about 2 s before the burst.
- **Genshin:** the colour of the falling star tells the rarity before the result.
- **PSA app:** its Grade Reveal turned grading into a moment worth screen-recording. Make the reveal something people want to share.
- **Slot roll:** use a near-miss feel (it ticks past 10 and lands on 9) and decelerate with a slight overshoot.
- **Juice without sound:** a hit-stop (60–100 ms freeze) on the key frame, plus overshoot, shake and flash.
- **Light rays:** a pre-built gradient layer that only rotates.
- **Flash:** a white overlay going opacity 0 → .9 → 0.
- **Shine:** a gradient pseudo-element moved with translateX, clipped by the case.
- **Phone performance:** pre-render the glows and animate only their opacity. Don't animate filters, `hue-rotate` or blend modes.
- **Haptic patterns:** rare flip about [30,40,60]; GEM MINT about [50,30,50,30,120].
- Gandalf's tone, carried from Phase 75: "Its a game we can go bold and big!"

</specifics>

<deferred>
## Deferred Ideas

- **Pack haul spotlight** (the best card lifts out big after the last flip). Gandalf said leave the haul as it is (D-04).
- **Staged FIFA-walkout build-up** (type icon, then name, then art). Not chosen. Could come back for a future top-tier rarity.
- **Tap-to-reveal grade** (a face-down label you flip yourself, as in the PSA app). Not chosen.

</deferred>
