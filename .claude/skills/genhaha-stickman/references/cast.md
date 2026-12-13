# Cast — more than one character

`stickman cast` draws the sheet (a ready copy of the roster page: `references/cast-roster.jpg`) (`./stickman-cast/cast-1.jpg` … `cast-5.jpg`: roster, poses, faces, props) — open it and pick.

## The 18 presets (`StickKit.cast`)

hero (the original: red scarf) · heroine (bob hair + scarf) · friend (spiky hair + headphones) · boss (bald, glasses, tie, round) · grandma (bun, glasses, cane) · grandpa (moustache, cane) · kid (small, big head) · teen-girl (pigtails, bow) · student (uniform, bag) · doctor (mask, coat, stethoscope) · chef (chef hat, apron, pan) · worker (hard hat, hi-vis) · teacher (ponytail, glasses, book) · angel (halo, wings) · devil (horns, tail) · cat-lady (curly hair, scarf, cat) · thief (mask, beanie, money bag) · king (crown, cape, beard).

## Define once, reuse everywhere

```js
const GRAN = { base: "grandma", shirt: "#c98bd8", off: 1.4 };     // one spec per person, declared at the top
K.man(S1.pop, GRAN); K.man(S2.pop, GRAN);                          // identical look in every scene
```

- Never change colours or hair per scene: the viewer must recognise the same person.
- Give each person a different `off` (blink phase) so two people never blink together.
- A brand-new person: `{ hair, hairColor, skin, scarf, glasses, shirt, stripe, coat, pants, shoes, body: "thin|round|tall|short|kid|old", accessories: ["glasses","tie:#d9202b","hat:chef","bag:#2e5fa8", …], hold }` (full list in `template/README.md`).
- Several people in one scene: `K.stage(S, [{ who: m1, x: 200, to: 540 }, { who: m2, x: 880, to: 540, talk: [t0, t1] }], t)`; three people at x = 200 / 540 / 880 at scale 1.0–1.05. Keep each person on the same side of the screen in every scene and face the other with `to`.
- Speech bubbles: `K.speech(S.pop, { text, x, y, kind })` made after the characters; `.aim(head.x, head.y - head.r - 14)` points the tail at the speaker; `.pop(t, t0, { out })`. Text ≥ 44 px, ≤ 2 lines, same hold rule as chips, above the head and below y 250. A bubble never replaces the subtitle.
- Everyone speaks with the one narrator voice; the bubbles carry the "dialogue" as short written lines.
<!-- genhaha:918e567437d5 -->
