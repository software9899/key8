# AI picture plates (Pro, optional) — locked prompts and provider results

A *plate* is one AI-drawn 9:16 sketch picture per scene on a **pure white page**. Numbers, chips, subtitles and moving props are laid over it by code, so the picture never contains text. `node "$SK" plate` builds the prompt below for you; paste the same blocks by hand if you use another tool.

## The locked blocks (same text as `scripts/plate.mjs`, `plate --list` prints them)

**STYLE** (first in every prompt)

> Hand-drawn whiteboard doodle illustration in vertical 9:16 portrait format. Simple stick-figure characters with a perfectly round white head, wobbly black marker pen outlines of slightly uneven thickness, expressive faces (eyebrows, small mouth, wide round eyes), flat spot colours only with no shading and no gradients, pure white background with lots of empty white space. Mostly empty page: keep the top 26 percent and the bottom 22 percent of the picture completely empty white, keep everything inside the middle 70 percent of the width. Simple doodle props only and one tiny sketchy ground scribble under the feet.

**CHARACTERS** (paste the block of every character that appears, unchanged, in every prompt — this is what keeps them consistent)

> EVERYMAN: a stick figure with a round white head, a few short black spiky hair strokes, wearing a bright RED hooded sweatshirt (hood down, drawstrings, front pocket), dark blue trousers, black shoes.
>
> BUSINESSMAN: a stick figure with a round white head, neat short black hair, wearing a plain WHITE dress shirt and a BLACK necktie, dark grey trousers, black shoes, confident half-lidded eyes, one raised eyebrow and a small smirk.

**SCENE** (the only part you write, English, one sentence: who does what, which props; expression; where)

> Scene: the everyman sits at a simple wooden school-style desk with a takeaway coffee cup on it, looking tired, a wall calendar with a few tick marks behind him, a glass jar of green banknotes on the right.

**NEGATIVE / END** (last in every prompt)

> Pure white background, no text, no letters, no numbers, no logos, no watermark. Only these colours: black marker line, red hoodie, green banknotes, wood brown, soft yellow coin. No 3D, no photo, no realistic anatomy, no shadows, no gradients, no copyrighted characters.

Rules: aspect 9:16 portrait (`--shape portrait`: OpenAI makes 1024×1536, Gemini 9:16; the kit fits either inside the page without cropping). Never ask for text, numbers, logos or a real brand in the picture — chips and numbers are code. Generic stickmen only; never name a copyrighted character. English prompts only. Look at each plate: fix by changing the SCENE sentence, regenerate at most once.

## How a plate is used in the clip

```js
const S = K.scene("hook", { bg: "paper", floor: false });
K.plateOr(S, "hook", () => { /* code-drawn fallback: K.man(S.pop,{base:"hoodie"}) … */ });
// overlays that always exist (plate or not): chips, K.num count-up, arrows, jar/cash pops
```
`plate` writes `plates.js` (`window.PLATES = { hook: "assets/gen/plate-hook.png" }`). A shot without a file keeps its code-drawn scene. The plate is blended with *multiply*, so its white drops out against the grain paper. The camera does a slow push-in/pan; overlay props pop in on top.

## Which provider draws this look best (test 2026-10-29, same prompt, portrait)

| Provider / model | Result | Verdict |
|---|---|---|
| **OpenAI `gpt-image-2.5-flare`, quality low, 1024×1536** | Round-headed stickmen, wobbly marker line, red hoodie and black tie correct, brown desk, calendar ticks, green-notes jar, lots of white, no text | **Best — use as the default** |
| Gemini `gemini-nano-banana-2.1`, 9:16 | Right idea, character smaller and thinner line, a bit more empty, small calendar text artefacts possible | Good second choice |
| Cloudflare FLUX.1 schnell | Square picture, drifts to realistic people, garbled letters on the calendar, a scribbled signature | Not for this look (fine only for plain mood plates) |

Cost: about 1–2 US cents per OpenAI low plate at list price (Gemini image a few cents, Cloudflare FLUX well under 1 cent) — prices change, check the provider's page; ≈ 8–10 plates per clip. The owner's earlier tests agree: OpenAI low/medium is good for illustrated looks, FLUX/Pruna are for plain plates only, Recraft only for flat vector.
<!-- genhaha:ba95890b09fd -->
