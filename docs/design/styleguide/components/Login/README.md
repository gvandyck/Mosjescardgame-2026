# Login

The Login screen and the pieces the screens around the game share: profile tiles, the new-player field, the card fan and the top bar (Bench v2, 29 Nov 2026). Code: `prototypes/bench-v2/css/shell.css` and `js/app/login.js`.

- **Local only.** A player is just a name, saved on the device. No password, no account (Firebase comes later). Say so on the screen in the `.note` line.
- **Profile tile** (`.profile`): a full-width button, `ui-panel-strong` fill, `ui-line` border, `r-btn` corners, at least 60px tall. Avatar, name (Sora 800) with "Last here today" under it in `ui-muted`, and a mint `›`. Border turns `ui-accent` on hover. Saved players are listed last played first.
- **Avatar** (`.avatar.you`): initials in a 36–40px circle with a **mint ring** for your own profile. The game's plain `.avatar` (orange ring) stays the opponent.
- **Divider** (`.or`): small uppercase text between two `ui-line` rules ("or a new player").
- **Name field** (`label.fld` + input, at least 48px tall): max 20 letters, spaces tidied. An error shows under it in `ui-danger` (`.err`): empty name, too long, or a name already on this device.
- **Button:** `.btn.primary` ("Let's go") when there are no saved players; a plain `.btn` ("Add and play") when there are, so the profile tiles stay the main action.
- **Card fan** (`.fan`): three Mosjes from the deck, rendered by `MosjesCards.renderCard`, tilted ±9°. Decoration only (`aria-hidden`). `--cw` 104px on the phone, 210px on desktop.
- **Top bar** (`.topbar`): a glass bar with your avatar and name on the left and a ghost button (Switch player) on the right.
- **Layout:** phone = one column, centred (max 430px). Desktop (1100px and up) = the title and card fan on the left, the login panel (440px) on the right.
