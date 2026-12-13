# Avatars — choosing and setting the faces of the speakers

Each speaker is a round avatar with a coloured ring, a soft halo, a name tag and a role. The face is drawn in code (flat SVG, no photos, no emoji), so it is free, light and the same on every machine. It lives inside `template/podcast.js`; nothing extra to install.

## Life (automatic, deterministic)
- Speaker: gentle bob and head tilt, quick blink, mouth opens on every spoken syllable. The mouth follows the per-character times in `timing.js` (`TTS_TIMING.chars`); without them it follows the line timing.
- Listener: dimmed to 55 %, slow breathing, slow blink.
- Photo avatar: breathing and a small lift while talking (no mouth).
- Every frame is a pure function of time, so a re-render is identical.

## video.json
```json
"speakers": {
  "ton": { "name": "ต้น", "role": "พิธีกร", "color": "#f0b46a", "deep": "#2a2118", "voice": "th-TH-NiwatNeural",
           "avatar": { "preset": "man", "hair": "side", "skin": 2, "accessory": "headphones" } },
  "fon": { "name": "ฝน", "role": "แขกรับเชิญ", "color": "#6fd0c0", "deep": "#16282a", "voice": "th-TH-PremwadeeNeural",
           "avatar": { "preset": "woman", "hair": "long", "skin": 3, "shirt": "#3f8f86" } }
}
```
All fields are optional; `color` is the ring, `deep` the circle background.

| field | values | default |
|---|---|---|
| `preset` | `man`, `woman`, `neutral` (face shape, brows, shoulders, neckline) | from `speakers.<id>.gender` (`"m"`/`"f"`) or the voice name (Niwat, Premwadee, Aria, Guy …), else by speaker order |
| `hair` | `short`, `side`, `curly`, `long`, `bun`, `buzz`, `none` | by speaker order (side, long, curly, bun) |
| `skin` | 1 fair, 2 light, 3 tan, 4 brown, 5 deep, or `"#hex"` | 2 |
| `hairColor` | `"#hex"` (black `#25201e`, brown `#4a3326`, chestnut `#8a5a34`, blond `#b9893f`, grey `#6d6f78`) | black |
| `shirt` | `"#hex"` | the speaker colour mixed 30 % toward `deep` |
| `accessory` | `none`, `glasses`, `headphones`, `headset`, `mic` | headphones, none, glasses, headset by order |

3 presets × 7 hairs = 21 faces before accessories; with 5 skin tones, 5 hair colours and free shirt colours that gives hundreds of distinct people. Shortcuts: `"avatar": "initial"` keeps the plain initial-letter circle.

## Choosing avatars to match the characters
- Host and guest must be easy to tell apart at thumbnail size: different hair silhouette (short vs long/curly) and one accessory difference (headphones vs none/glasses), plus the two ring colours.
- Match the story: a gadget reviewer gets headphones or a headset, a doctor or teacher gets glasses and no headphones, a radio-style host gets a mic. Do not use headphones for everyone.
- Match the voice: a male edge voice with a `woman` face looks wrong. Set `gender` or `preset` explicitly when the voice name is unusual.
- Age: grey `hairColor` with `curly`/`short` reads as older; `bun` with fair skin reads as young.
- Fictional characters only. Do not try to draw a real, named person; use `neutral` and a role instead.
- Shirt: keep it close to the speaker colour (the default) so the ring and the person feel like one unit; avoid pure white or pure black.
- Three or four speakers: avatars shrink and the face details stay readable down to about 230 px; use different presets and accessories so nobody repeats.

## Using the user's own photo
```json
"avatar": { "photo": "assets/user/me.jpg", "focus": "50% 30%", "zoom": 1.1 }
```
- The file goes in `<project>/assets/user/` (create the folder; jpg or png, square-ish, face centred, at least 600 px). It is shown cropped to the circle, with the same ring, halo and name tag.
- `focus` moves the crop (CSS object-position, default `50% 35%`), `zoom` enlarges it (default 1).
- Only the user's own photo, supplied by the user. A photo of any other real person needs that person's consent, and a clip about a real private person must not show their face (see the true-story safeguards). Never commit or share the photo; the final MP4 is the only output.
- Mixed is fine: the host as a photo, the guest as an illustrated avatar.

## Tips
- Look before rendering: `podcast frames --at 0.5,5` and check the faces are not cut at the circle edge.
- The cover image shows both speakers lit, in a neutral pose.
- Do not change `deep` to a light colour: the circle background must stay dark so the ring and name text keep contrast.
- A new look needs no script change: edit `video.json`, run `podcast voice` (re-writes timing.js, uses the voice cache, free), then `podcast render`.
<!-- genhaha:2358b87b825f -->
