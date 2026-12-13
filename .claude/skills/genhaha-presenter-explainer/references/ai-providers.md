# Optional AI providers (voice and pictures)

**API keys are optional.** With no key this skill works exactly as before: free edge-tts voice, the built-in vector presenter,
and pictures you supply yourself. Keys only make the voice sound better and let you generate insert pictures.

- edge-tts is **free**. Paid providers **cost money per use** — check each provider's pricing page before a long run.
- A key is sent **only to its own provider** (ElevenLabs, OpenAI, Google, Cloudflare). Never to anyone else.
- Never paste a key into SKILL.md, `captions.js`, `video.json`, a chat message or a commit.

## Pro mode at a glance

Pro mode is optional: better voices and pictures through the user's **own** key. Free (edge-tts, drawn visuals, the user's own files) is the default and always works. Step-by-step key guide: https://videos.genhaha.com/skills#keys

| Provider | What for in this skill | Env var | Where to get the key | Cost |
|---|---|---|---|---|
| Google Gemini | voices (natural Thai); pictures (Interactions API, model `gemini-nano-banana-2.1`) | `GEMINI_API_KEY` | https://aistudio.google.com/apikey | ราคาเปลี่ยนได้ ดูหน้าผู้ให้บริการ |
| OpenAI | voices; pictures (`gpt-image-2.5-flare`) | `OPENAI_API_KEY` | https://platform.openai.com/api-keys | ราคาเปลี่ยนได้ ดูหน้าผู้ให้บริการ |
| ElevenLabs | voices (most choice, exact word timing) | `ELEVENLABS_API_KEY` | https://elevenlabs.io/app/settings/api-keys | ราคาเปลี่ยนได้ ดูหน้าผู้ให้บริการ |
| Cloudflare Workers AI | Gemini voice through one Cloudflare bill; pictures (FLUX.1 schnell, fast and cheap, square output) | `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` | https://dash.cloudflare.com/profile/api-tokens (Workers AI) and the Account ID on the dashboard home | ราคาเปลี่ยนได้ ดูหน้าผู้ให้บริการ |

Prices for pictures and voices change; check each provider's pricing page before a long clip. The skill never invents a price.

```bash
node "$EX" keys                                  # set / not set per provider (never the value), what it unlocks, how to add it
node "$EX" keys --prepare                        # project .env with empty lines + .env added to .gitignore
node "$EX" voice --provider gemini               # openai | elevenlabs | cloudflare | edge (free default)
node "$EX" image --prompt "<english>" --name hero --provider gemini --dry-run   # prints the request, calls nothing
```

- Keys live only in environment variables or a project `.env` (git-ignored). Never paste one into a chat; if you did, delete the message and rotate the key.
- Missing key or a failed call → the free path is used automatically (voice: edge-tts; image: exit code 3, no picture, free visuals stay).
- `--provider` overrides `PE_TTS` for one run; `PE_TTS` / `PE_VOICE` / `PE_TTS_MODEL` set it for the shell.
- Pictures: English prompt, no text/logos/real people; saved to `assets/gen/<name>.png`; at most 12 per project (`--cap N`); `PE_IMAGE` picks a default provider, `PE_IMAGE_MODEL` a model. Request shapes live in `scripts/lib/pro/providers/` (one small file per provider, checked against the providers' docs in October 2026 — if a provider changes its API the call fails and the free path is used).

## Where to put keys

Either export them in your shell, or put them in a file named `.env` in your project folder (or the folder you run the command from):

```
# .env   — add ".env" to .gitignore. Never commit it.
ELEVENLABS_API_KEY=...
OPENAI_API_KEY=...
GEMINI_API_KEY=...
CLOUDFLARE_ACCOUNT_ID=...
CLOUDFLARE_API_TOKEN=...
```

A real environment variable wins over `.env`. The skill never prints a key and never writes one into a file.

## Select a provider

| Step | Variable | Values | Default |
|---|---|---|---|
| Voice | `PE_TTS` | `edge` · `elevenlabs` · `openai` · `gemini` · `cloudflare` | `edge` |
| Insert pictures | `PE_IMAGE` | `openai` · `gemini` · `cloudflare` | none (you supply the PNG) |

Optional overrides: `PE_TTS_VOICE` (voice name/id), `PE_TTS_MODEL`, `PE_TTS_STYLE` (delivery hint, OpenAI and Gemini voices),
`PE_IMAGE_MODEL`. If you select a provider whose key is missing, the voice step falls back to edge-tts and says so; the image step stops
with a clear message.

```bash
node "$EX" doctor                       # "providers" section: which keys are set (yes/no) and what each step will use
PE_TTS=gemini node "$EX" voice --project my-clip
PE_IMAGE=openai node "$EX" image --prompt "a flat red bicycle on a plain light background" --out assets/user/bike.png
```

Image options: `--shape square|portrait|landscape` (default square), `--quality low|medium|high` (default low = cheapest; OpenAI).
Use the file as a normal insert picture (`K.insert`). Without an image key, just save your own PNG/JPG at that path.
Check every generated picture shows what the line says; no real person's face.

How timing works with any voice: the mouth movement and karaoke subtitles come from the loudness of the final voice track, so no
provider needs word timestamps. Leading/trailing silence of cloud clips is trimmed, and every clip is tempo-fitted to
14.4 Thai characters per second (limit 0.8x to 1.35x; if a voice is very slow, shorten the line or add `PE_TTS_STYLE="brisk"`).

---

## ElevenLabs — voice only

- Does: natural Thai/English voice. Get a key: https://elevenlabs.io/app/settings/api-keys (docs: https://elevenlabs.io/docs/api-reference/text-to-speech/convert)
- Env: `ELEVENLABS_API_KEY`
- Model: default `eleven_v3` (many languages incl. Thai); `eleven_multilingual_v2` / `eleven_flash_v2_5` are alternatives. Voice: `PE_TTS_VOICE=<voice id>` from your Voice Library (default is a stock voice, English-leaning; pick a Thai one for Thai).
- Pricing: https://elevenlabs.io/pricing
- Select: `PE_TTS=elevenlabs`
- Test: `PE_TTS=elevenlabs node "$EX" voice --project my-clip`
- Errors: 401 = wrong key; 402/429 = no credits or rate limit; 422 / "voice not found" = bad `PE_TTS_VOICE`; model not allowed = try `PE_TTS_MODEL=eleven_multilingual_v2`.

## OpenAI — voice and images

- Does: voice (text-to-speech) and generated pictures (GPT Image). Key: https://platform.openai.com/api-keys (docs: https://platform.openai.com/docs/guides/text-to-speech, https://platform.openai.com/docs/guides/image-generation)
- Env: `OPENAI_API_KEY`
- Voice: model `gpt-4o-mini-tts` (reads Thai), voices such as `coral` (default), `alloy`, `ash`, `ballad`, `echo`, `fable`, `nova`, `onyx`, `sage`, `shimmer`, `verse`, `marin`, `cedar`. `PE_TTS_STYLE="speak briskly and warmly"` steers delivery. The voices are AI voices.
- Images: default model `gpt-image-2.5-sunburst` (override with `PE_IMAGE_MODEL`, e.g. `gpt-image-1`), 1024-px sizes, quality `low` by default.
- Pricing: https://platform.openai.com/docs/pricing
- Select: `PE_TTS=openai` and/or `PE_IMAGE=openai`
- Test: `PE_IMAGE=openai node "$EX" image --prompt "a red bicycle, flat style" --out assets/user/test.png`
- Errors: 401 = wrong key; 429 = no credit/rate limit; 403/404 "model not found" = your account cannot use that model (set `PE_IMAGE_MODEL` / `PE_TTS_MODEL`); image blocked = a safety filter, reword the prompt.

## Google Gemini — voice and images

- Does: voice (Gemini speech generation, good Thai) and generated pictures. Key: https://aistudio.google.com/apikey (docs: https://ai.google.dev/gemini-api/docs/speech-generation, https://ai.google.dev/gemini-api/docs/image-generation)
- Env: `GEMINI_API_KEY`
- Voice: model `gemini-3.8-flash-tts` (default); voice names such as `Kore` (default), `Puck`, `Charon`, `Aoede`, `Zephyr`, `Fenrir`. `PE_TTS_STYLE="cheerful and clear"` sets delivery. Keep text as plain spoken words (the model reads it verbatim).
- Images: default model `gemini-3.1-flash-lite-image` (fast, cheapest); `gemini-nano-banana-2.1` or `gemini-3-pro-image` for higher quality via `PE_IMAGE_MODEL`.
- Pricing: https://ai.google.dev/gemini-api/docs/pricing  (a free tier may exist for some models — check the page)
- Select: `PE_TTS=gemini` and/or `PE_IMAGE=gemini`
- Test: `PE_TTS=gemini node "$EX" voice --project my-clip`
- Errors: 400 "API key not valid" = wrong key; 429 = quota; 404 model = name changed, check the docs and set `PE_TTS_MODEL` / `PE_IMAGE_MODEL`; "no audio/image in the answer" = the model refused or the key's project lacks access.

## Cloudflare Workers AI — voice and images

- Does: voice and pictures through one Cloudflare account. Get an account id and an API token with Workers AI permission: https://dash.cloudflare.com/profile/api-tokens (docs: https://developers.cloudflare.com/workers-ai/)
- Env: `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` (`CLOUDFLARE_API_KEY` is accepted as the token name too)
- Voice: default `google/gemini-3.8-flash-tts` (Gemini voices such as `Kore`; Thai works). For a Workers AI `@cf/...` model set `PE_TTS_MODEL=@cf/...` (check it supports your language — many are English only).
- Images: default `@cf/black-forest-labs/flux-1-schnell` (fast, cheap, JPEG converted to PNG).
- Pricing: https://developers.cloudflare.com/workers-ai/platform/pricing/ (some models have a daily free allowance; third-party models bill to your account)
- Select: `PE_TTS=cloudflare` and/or `PE_IMAGE=cloudflare`
- Test: `PE_IMAGE=cloudflare node "$EX" image --prompt "a red bicycle, flat style" --out assets/user/test.png`
- Errors: 401/403 = token lacks Workers AI permission or wrong account id; 429 = limit; "model not found" = set another model id from the Workers AI catalog.

---

## Beginner order

1. Start with nothing (edge-tts, free). Make a clip first.
2. If the voice is not good enough: Gemini or ElevenLabs for voice.
3. If you want generated insert pictures: Gemini or Cloudflare (cheap), OpenAI for the best quality.
4. Always run `doctor` after adding a key, and test with a short clip before a long one.
<!-- genhaha:40b37daf5e7d -->
