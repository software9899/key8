# Cast — Stick Man 2

Two recurring characters (use one preset per person for a whole story; they blink out of phase):

| Preset | Who | Look |
|---|---|---|
| `hoodie` | the everyman | round white head, short black spiky hair, RED hooded sweatshirt (hood down, drawstrings, pocket), dark blue trousers, black shoes |
| `suit` | the businessman | round white head, neat black hair, WHITE shirt (white sleeves), BLACK tie, dark grey trousers, black shoes; use face `confident` |

`K.man(S.pop, { base: "hoodie" })` · override anything: `{ base: "hoodie", shirt: "#2a7" }`. The 18 stickman-kit presets (hero, grandma, doctor, chef, …) still exist for guests; `node "$SK" cast` draws every preset, pose, face and prop into `stickman2-cast/cast-1..5.jpg`.

Spec keys (all optional): `hair` (none fringe bun bob long ponytail spiky curly bald-cap pigtails beard) · `hairColor` · `skin` · `shirt` · `sleeves` (true = sleeve colour = shirt, or `#hex`; draws thick outlined sleeves) · `pants` · `shoes` · `body` (thin round tall short kid old) · `accessories` (`hoodie`, `tie:#hex`, `glasses`, `hat:cap`, `bag`, …) · `off` (blink phase).
Poses: stand wave wave2 point point-up shrug cheeks hold scroll sit sitchair walk run jump lie think facepalm clap carry bow lean arms-cross cheer fall (+`{talk:true}`). Faces: neutral happy sad worried surprised think angry tired sleep wide confident excited flat nervous smirk shout cry sleepy blush-love sweat-smile wink laugh.
<!-- genhaha:ba95890b09fd -->
