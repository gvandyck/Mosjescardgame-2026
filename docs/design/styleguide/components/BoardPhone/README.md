# BoardPhone

The battle board on a phone (390–430px wide), portrait, one screen with the hand scrolling sideways. From 1100px wide the game uses **BoardDesktop**.

## Top to bottom
1. **Opponent bar** (glass): name, hand/deck/discard counts, their KO track.
2. **Opponent Bench** (3 slots), then **their Active**.
3. **Place strip** (glass): Place art, name, effect, PLACE tag. Empty: "No Place".
4. **Turn banner** (colours under review, see below): mint "Your turn" with turn number and whether Energy is attached; on their turn an orange outline "Speler 2's turn".
5. **Your Active**, then **your Bench**.
6. **Action sheet** (glass) for the selected Mosje or card: a recap of the opponent's last turn (orange outline), one button per legal action with the final damage, a KO tag when it knocks out, and the maths line.
7. **Hand**: cards at 88px, scroll-snap. Tap = inspect sheet with the full card and its actions.
8. **Bottom bar** (glass): your KO track, Log, End turn (primary).

## Changed on 22 Dec 2026
- No rings around cards here either: tiles follow **FieldTile**. The preview still shows the old rings and HP bars.
- A playmat stays **flat** on the phone, dimmed under each side.
- **Open:** the desktop board dropped mint and orange for blue and red. The phone's banner and recap still use them until Gandalf decides.

## Rules for the build
- Only legal actions are shown. Illegal ones are never offered.
- Between hot-seat turns, a full-screen scrim with "Pass to Speler 2" hides both hands.
- No blur on top of cards: bars and sheets only.
