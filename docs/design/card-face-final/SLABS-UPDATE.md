# Slabs · update 30 Nov 2026 (grade odds, condition on the card, the Obby grail)

How a graded card looks (30 Nov 2026). The **card inside the slab shows its own condition**, and a **Confetti copy that grades 10** gets the only red slab, the **Obby grail**. Builds on the styleguide's **Slab** component (clear case, label, glow by grade) and the signed-off card face. Live preview: MOSJES Design System → **SlabGrades**.

## Grade odds (per slabbed copy, out of 100)
10 → **6**, 9 → **14**, 8 → 30, 7 → 28, 6 → 12, 5 → 6, 4 → 3, 3 → 1. (Was 10 → 4, 9 → 16; changed 30 Nov so a Confetti 10 is rare but not impossible.)
- Holo 10 ≈ 1 in 50 packs (Holo 1 in 3 × 6%). Confetti 10 ≈ **1 in 1,700 packs** (Confetti 1 in 100 × 6%).
- Grades are rolled per copy when it's pulled, separately from the finish. Confetti doesn't get better grade odds.

## Condition on the card
The grade is the **lowest of the four scores**; the lowest is marked gold under the slab. Each score has its own visible flaw, scaled from none (10) to heavy (3) with `level = ((10 − score) / 7) ^ 0.7`:

| Score | What you see | How (inside `.mc`) |
|---|---|---|
| **Centering** | The whole print shifts on the card, so the black frame gets uneven and one edge label can get cut off. | `.print` wraps everything printed; `transform: translate(--cx, --cy)`. Shift by score: 9 → 0.8%, 8 → 1.6%, 7 → 2.4%, 6 → 3.2%, 5 → 4.2%, 4 → 5.2%, 3 → 6.2% (x), plus a smaller y. |
| **Corners** | Whitened, softened corners and light edge wear. | `.wear` overlay (white corner gradients + edge lines) at `opacity: --wear`; corners round by `--round` (up to 1.4em). |
| **Surface** | Fine scratches and a scuff that catch the light. | `.scr` overlay (thin white lines + soft patch), `screen`, `opacity: --scr`. |
| **Print** | Banding, a slight colour shift and ink spots. | `.band` overlay (fine lines, ink dots, cyan/magenta cast) at `opacity: --band`; `.print` gets `saturate` and `hue-rotate` by `--band`. |

A 10 shows none of it. The condition is fixed per copy, so it's the same in the Collection, the Condition close-up in SlabReveal and the slab.

## The Obby grail (Confetti 10 only)
- Label in **Obby red** (`brand-red` #BE1E2C) with white text, the **Obby mark** on the left, **OBBY GRAIL** where other labels say MOSJES GRADING, and a **rainbow edge** along the bottom.
- Glow: red + pink + blue (`--slab-glow-cf10`).
- Every other 10 keeps the white label with the rainbow number. The case stays clear (Gandalf's rule).

## The Wavey slab (7 Dec 2026, Gandalf picked design A)
Every **Wavey** copy, whatever its grade (9.5 or 10, also while it is still being graded):
- **Black glass** case, ice-blue glow (`--slab-case-wavey`, `--slab-glow-wavey`).
- **Silver ice-blue foil** label with Wavey's wave scales, black ink, the Obby mark on the left, **MOSJES · ✦ WAVEY** at the top (`.mslab.vs`).
- A Wavey 10's number is black, not rainbow. The red Obby grail stays for a Confetti 10 only.
