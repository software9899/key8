# Twist story craft — short twist stories written as data (local skill)

Every shot is a flat 2D cartoon picture (big round heads, slim bodies, dot eyes, no outlines, no nose) in an ordinary Thai place (home, alley, gate, hospital corridor) that a **mood** darkens and tints, with **lights** (lamp cones, window light, phone glow, light under a door) lifting parts of it. Evidence overlays tell the story: time chip, red clue ring, note / plaque cards, phone screens (alert, chat, order list, cameras), a CCTV frame. Subtitles are heavy white Thai; a `[keyword]` turns **gold** the moment it is spoken.
Good for: short spooky or family-drama twists of 25–60 s (ghost, stalker camera, a message that should not exist, a quiet reveal). Not for: crowds or action (use another style), realistic faces, data-heavy explainers, 16:9. **Vertical 9:16 only** (1080x1920; `new --aspect 16:9` is refused). Thai or English narration. No photos, no AI pictures. **You write only data**: one `const SCENE = {…}`. No functions, no engine code. Names are checked: a mistake makes the page show a **red "SCENE data error" card** (and `check` print the same messages) with the bad path, a "did you mean" guess and the valid names. Fix and preview again.

Workflow: `new` → write `captions.js` + `SCENE` + the section list → `voice` → `check` → `snapshot` (Read `renders/frames/sheet.jpg`) → `cover` → `render`.

## 1. Script
`captions.js`: one chunk per spoken line, grouped by shot id: `{ t, key, sfx?, pause?, say?, quote?, style? }` (`quote:true` wraps the line in “ ” on screen; `style:"redbox"` = red box per line). **Unique `key` per line** (`a1 a2 b1 …`): the scene data ties events to them. One shot = one picture, **3–5 s, 40–55 Thai characters** (never under 2.5 s). 6–9 shots for 30–45 s. Write numbers as Thai words in `t` (“ตีสองสิบสาม”) and draw digits with a chip/phone (“02:13”). Wrap the 1–2 words that carry the shot in square brackets: `"ฝนอยู่บ้าน[คนเดียว]"` — white, then gold when spoken. One bracket per line at most.
Arc: place + time → who is alone → a small wrong thing (notification, noise) → evidence (phone, camera, note) → the turn (a face looks at the lens, the number is wrong) → cut to black. Sfx names from `node "$TW" sfx --list` (`heartbeat`, `horror_hit`, `riser`, `light_buzz`, `ding`, `notif`, `creak`, `door_slam`, `footsteps`, `whisper`): `"horror_hit@w:ยิ้ม"` fires on that spoken word; leave the line before a hit silent.

## 2. Page (`index.html`)
One empty section per shot, in script order, ids `sc-<shotId>`, inside `#root` after `#stage`:
`<section id="sc-hook" class="clip" data-shot="hook" data-start="0" data-duration="5" data-track-index="1"></section>` (track-index 1, 2, 3 …). `node "$TW" voice` retimes them to the voice; the project's `SCENE` is the `const SCENE = {…}` block in the same file. Never edit `engine/*`.

## 3. Data: `SCENE`
```js
const SCENE = {
  pack: "thai-house-night",
  cast: { girl: { rig: "girl" }, fig: { rig: "figure" } },
  shots: {
    hook: { set: "bedroom", mood: "night-cold", cam: { x: 920, y: 1010, z: 1.4 }, drift: { z: 0.05 },
      lights: [{ id: "glow", type: "glow", x: 960, y: 960, r: 330, color: "#9fd0ff", a: 0.42 }],
      actors: [{ id: "girl", cast: "girl", x: 930, y: 1236, s: 1, pose: "phone", face: "neutral", z: 900 }],
      events: [{ at: 0.3, do: "chip", text: "00:11", icon: "moon" }, { at: 0, do: "hold", who: "girl", item: "phone", hand: "B" },
               { at: "@a1:เด้ง", do: "face", who: "girl", face: "worry" },
               { at: "@a1:เด้ง", do: "phone", kind: "alert", clock: "00:11", date: "ศุกร์", rows: [{ title: "ส่งอาหาร", text: "ข้าวต้ม 2 ชุด · วางหน้าห้องแล้ว", at: "@a1:เด้ง" }], until: "end" }] },
    cam3: { set: "cctv", mood: "cctv", cam: { x: 900, y: 960, z: 1 },
      props: [{ id: "sofa", type: "sofa", x: 1230, y: 1130, s: 0.62 }],
      actors: [{ id: "fig", cast: "fig", x: 900, y: 1040, s: 0.78, pose: "stiff", idle: false }],
      events: [{ at: 0, do: "cctv", label: "กล้อง 3 · ห้องนั่งเล่น", time: "00:11:20", wash: 0.22 },
               { at: "@b1:ยืน", do: "ring", on: "fig", dy: -170, r: 190 }, { at: 0.4, do: "pushin", to: { x: 900, y: 860, z: 1.32 } }] },
  },
};
```
Keys of `shots` are the shot ids of the script. Every shot needs `set` (+ usually `mood`). Frame is 1080x1920, feet line y ≈ 1250, camera reference x 900, y 960. Subtitles sit at y ≈ 1310–1500: keep faces and cards above 1300.

**Shot fields:** `set` · `mood` · `cam {x,y,z}` start camera · `drift {x,y,z}` slow move all shot long (free life) · `vig {cx,cy,r,a,hole}` vignette focus for close-ups · `enter` · `actors[]` · `props[]` · `lights[]` · `events[]`.
**Valid names (validated):**
- `set`: living cctv gate gate-day alley corridor ward bedroom door fence
- `mood`: none day-warm evening night-cold horror-dim cctv (or `{ dark:[colour,α], tint:[colour,α], vig:[α,colour,radius] }`)
- `enter`: cut (default) wipe flash pop black
- `cast` rig: girl mom figure grandpa rider boy aunt dad (`figure` with `back:true` = seen from behind; recolour with `top`, `bottom`, `hair`)
- `face`: neutral smile smirk worry sad scared shock blank sleepy cry grin scream
- `pose`: idle stiff talk talk2 wave scared handsup shrug hold point phone call hug sit run · walk `gait`: walk run sneak slow shuffle
- `props.type`: sofa tv lamppost pillar(`opts.num`) door(`opts.open`,`opts.note`) tablelamp(`opts.on`) wardrobe shoes parcel camera plant chair bench mailbox
- held `item`: phone torch envelope parcel bag cup (event `hold`, hand "A" or "B")
- `lights[].type`: cone (lamp → floor) slab (window light) spot glow (phone / candle) crack (under a door); each needs an `id`, `a` 0–1; `on:false` starts off
- emote `kind`: ! ? sweat anger heart stars note sparkle zzz dots

**Actor:** `{ id, cast, x, y, s, flip, face, pose, t (appear time), anim: pop|cut|drop|slide, says:[keys], gesture:false, idle:false, z }`. **Prop:** `{ id?, type, x, y, s, flip, rot, t, anim, opts }`.

**Time** (`at`, `until`, `t`, rows `at`): a number = seconds from the shot start · `"@key"` line start · `"@key:word"` the moment that word is spoken (copy the word exactly from the line) · `"@key.end"` · `"end"` · suffix `+0.3` / `-1.2` (`"end-1.2"`).

**Events (`do`):**
- people: pose face walk(`to`,`gait`,`until`) move(`to`) hop shake tilt spin flip scale show hide hold drop emote text bubble lines
- light/mood: light flicker reveal(`light`) mood vig
- camera: pushin(`to`,`until`) jump(`to`,`amp`: hard cut-in + shake) cam shake-cam flash tint
- overlays: `chip` {text, icon moon|sun|none} · `ring` {on|x,y, r, dy, space?} · `card` {variant plaque|plate|note, title, kicker, lines} · `phone` {kind alert|chat|ledger|cams, rows[], title, sub, clock, date, until} · `cctv` {label, time, wash, until} · `wave` · `end` {text "(จบ)", size, d} · `blackout`
- `ring` uses world coordinates (follows the camera). To circle something on a phone or card use `space:"screen"` (screen x 0–1080) and list the ring **after** the phone/card event.

## 4. Recipes
| beat | data |
| --- | --- |
| slow push toward the clue | `{ at: 0.4, do: "pushin", to: { x: 900, y: 860, z: 1.32 } }` |
| hard cut-in close-up | `{ at: "@e1:ยิ้ม", do: "jump", to: { x: 900, y: 775, z: 2.7 }, amp: 14 }` |
| swap "back to camera" for "faces us" | second actor with `face:"grin"`, `t:"@e1:ยิ้ม"`, `anim:"cut"`, plus `{ do:"hide", who:"fig", at:"@e1:ยิ้ม", d:0 }` |
| note on a door | `{ at: 0.3, do: "card", variant: "note", lines: ["อย่าเปิด", "ประตู"] }` |
| reveal with light | `{ at: "@x:คำ", do: "reveal", light: "under" }` (a `crack` light with id `under`) |
| end | `{ at: "end-1.2", do: "blackout" }`, `{ at: "end-0.7", do: "end", text: "(จบ)", size: 110, d: 0.4 }` |

## 5. Rules
- Real people in the story are invented: no real names, brands, or logos. No emoji, no glass cards, no name tags unless asked.
- 3–5 s per picture; never repeat the same picture twice in a row without a change (push-in, new overlay).
- Phone screens are about 1040 px tall around y = 790: do not put anything else under them. A phone covers the actors behind it.
- Keep lights inside the picture; if you move the camera far from x 900 / y 960, lights placed in world coordinates drift against the set: keep `cam` near the reference or move lights by the same offset.
- Max: 14 shots, 6 actors, 16 props, 8 lights, 40 events per shot.
- `snapshot` every shot before `render`; a red card means the data is wrong; do not render until it is gone.
- To hold a picture longer, add `pause` (seconds) on the NEXT shot's first line: the silence is added before that line, so the previous shot lasts that much longer.
<!-- genhaha:2af91b8c41e8 -->
