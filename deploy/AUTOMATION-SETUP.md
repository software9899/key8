# Personal channel automation

This release adds `/dashboard` (stock and annual planning) and `/automation` (per-channel production). The landing page `/` keeps its top navigation without a sidebar. Operational pages share the sidebar and studio control styles.

## Deploy and open

Run from your Mac checkout:

```sh
zsh deploy/update.sh
```

The update checks Node's built-in SQLite support before copying code, preserves the data volume, and installs the worker upload proxy (200 MB). Server runtime: Node 22.13 or newer, ffmpeg and ffprobe. Only one application server instance may operate the JSON social publishing queue. SQLite is used for the new automation records; existing projects, accounts, social connections and posts remain JSON records.

Use an admin account, the configured `CLAUDE_OWNER_EMAIL`, or set `AUTOMATION_OWNER_ID` to your member ID in the production `.env`. Do not paste API keys or worker tokens into chat. New automation settings are disabled by default. Existing legacy campaigns retain their settings until stopped.

1. In Channels, create/edit genre, audience, tone, keywords, editorial style and posting slots. Account creation and platform authorization are done by you on the platform.
2. Open Dashboard. It counts existing files by channel and separates stock, production and reserved posting queues. Stock includes videos awaiting review. Unassigned uploads remain separate. Annual targets default to the channel's posting slots and daily cap; select a channel to edit all 12 months, save per year, or download CSV. Saving a yearly target does **not** start production or publish. Historical production remains counted after media expiration; stock does not.
3. Open the channel's Automation workspace. Set goal, pillars, forbidden topics, source notes, pronunciation pairs, daily volume and estimated budget. Choose prepare/review/auto and the intended privacy.
4. Start with one clip and inspect the voice, images, subtitles and factual content. Then enable continuous queue filling if desired.

## Mac production worker

The public server is memory constrained. The new pipeline delegates voice and rendering to an outbound worker rather than enabling Chromium on production.

Requirements: Node 22.13+, repository dependencies (`npm ci`), ffmpeg/ffprobe, Google Chrome on Mac and the desired macOS voice (Kanya by default). Install the voice in macOS if unavailable. Linux can use a configured MMS or Google TTS provider and Chromium via `CHROME_PATH`. Espeak is rejected for this production worker.

In Automation → เครื่องผลิต, create a token and download `worker.token`. The token is shown once; only a hash is stored on the server. Keep the token file private:

```sh
chmod 600 /absolute/path/worker.token
KANG_SERVER_URL=https://key8.orgpert.com \
KANG_WORKER_TOKEN_FILE=/absolute/path/worker.token \
npm run worker
```

Leave the process and computer awake while producing. The worker serves only composition/fonts on loopback port 8791; the server does not connect into your home network. Use `KANG_WORKER_PORT` to change the port. Its local cache is `~/.kang-video-worker` (override `KANG_WORKER_DATA_DIR`). Stop with Ctrl+C. Revocation is available in the workspace.

A 120-second lease and 20-second heartbeat protect each render. Interrupted render work is retried at most three times. Scripts get at most two writing attempts. Overlong narration keeps natural speed and returns for script editing; it is not accelerated aggressively. After editing in Studio, use “ผลิตใหม่จากบทที่แก้”. Worker narration supports the pronunciation pairs without changing subtitle text. Cancellation is checked during rendering and on upload; an in-progress speech subprocess may finish before stopping.

## Publishing and stop behavior

The worker returns video and subtitle timings. Server checks decode, H.264, portrait dimensions, duration, audio, silent/black segments and subtitle timing. These are technical checks, not factual verification, copyright clearance or a judgment of natural pronunciation. Finance, health and news-style channels always require review. Completed clips also appear in history; those managed by automation are excluded from the older auto-match loop to avoid duplicate scheduling.

The publisher stores a media snapshot and reconciles IDs. An ambiguous remote upload goes to review and is never blindly retried. A post more than 30 minutes late moves to the next free channel slot. “หยุดทั้งหมด” stops new automation work, disables continuous filling and older automatic matching, pauses campaigns and holds queued posts. Uploads already sent to a social platform cannot be recalled by this button. Releasing stop permits pending production to continue; held posts require deliberate retry from Channels. Cancelling a run that is already scheduled must be done in the posting queue.

YouTube/Facebook require your valid connected account and the appropriate platform scopes. Facebook integration publishes Page videos, not a promise of Reels support. TikTok personal/internal-only Direct Post utilities are not eligible under TikTok's intended-use guidelines; this app keeps TikTok in prepare/review, with platform-permitted/manual publication. See [TikTok guidelines](https://developers.tiktok.com/doc/content-sharing-guidelines/). No platform approval or public visibility is guaranteed by saving a token.

## Metrics and learning

Opt-in polling starts at 6 hours and repeats about every 6 hours up to 30 days. Snapshots are assigned to 6/24/72/168-hour buckets; only observations near the bucket qualify. Missing data stays null. Raw API response data is retained alongside the normalized snapshot.

- YouTube: public statistics through Data API; retention additionally needs `yt-analytics.readonly`. Analytics may lag. [Channel reports](https://developers.google.com/youtube/analytics/channel_reports).
- TikTok: `video.list` and the actual public video ID are needed; upload/publish IDs are not public video IDs. No retention is assumed.
- Facebook: optional returned Page video insights; unavailable/retired metrics remain absent. Import CSV when permissions/metrics are unavailable.

CSV schema is shown in the workspace. Use true collection timestamps, not an invented historical time. Use `paid=true` for promoted videos and `provisional=true` for incomplete figures. API polling cannot determine all off-platform promotion; mark such data through imports. Imported values are user-provided and cannot be independently certified by the app.

Experiments vary only hook or duration and receive roughly 20% of new runs. Comparison uses the same channel and approximately 72-hour observations, at least 10 clips per arm with at least 100 views each. A deterministic bootstrap interval and minimum 10% median improvement gate automatic promotion. This is observational evidence, not a causal experiment. Auto-learning has a seven-day activation cooldown. Prior-version activation/rollback is explicit. Topic generation sees recent measured topic observations but retains the channel's audience and boundaries. No production source code is rewritten automatically.

## Budgets, backup and retention

Budgets reserve a user-defined estimate per clip (including the writing/art work), plus topic planning. They are not metered provider invoices or a guaranteed API-spend cap. Record actual costs from your bill; also set provider-side spending limits. Retries/regeneration that need new production reserve additional budget. Failed reservations roll back atomically; failed work keeps its reserved amount until reconciled. Daily budget boundaries use Asia/Bangkok.

The server creates a consistent SQLite snapshot daily in `data/automation-backups`, retaining seven dated snapshots. This is database-only, not a full disaster-recovery backup. The UI export is an owner-scoped JSON report without worker secrets, not a full restore archive. A full backup needs the **entire data directory**, including `social.key`, existing JSON stores, `automation.sqlite` and its WAL files, plus media. The simple consistent procedure is to stop the kang application container, copy/archive the data volume to protected backup storage, then start it. Restore while stopped and keep the original encryption key; test restoration separately. Do not replace a live SQLite file or publish backups under the web directory.

History download copies expire after seven days. Automation originals remain available for review until cleanup. The cleanup button removes completed/cancelled automation originals older than 30 days; scheduled media snapshots are preserved. Worker failures may leave temporary local artifacts for diagnosis; remove obsolete directories under `~/.kang-video-worker/worker-jobs` while the worker is stopped.

## Validation

```sh
npm run test:social
npm run test:automation
```

Tests cover ownership, budgets/rollback, leases/revocation, quality checks on real ffmpeg-generated files, stop controls, worker-upload-to-history-to-schedule integration, duplicate reconciliation, CSV nulls/idempotency, recipe decisions/rollback, stock counting and yearly plan isolation. External platform calls in tests use fixtures. A real Mac render, production deployment, OAuth permissions and real platform publishing must still be verified in your environment.

## Demo data without changing your account

Open `/dashboard?demo=1` or click “ลองดูข้อมูลตัวอย่าง 9 ช่อง” in the sidebar. The same browser tab keeps demo mode while visiting Dashboard, Channels, Automation, History, Studio and Auto. It shows nine fictional channels, 78 stock clips, 27 queued posts, 18 production tasks, historical posts, metrics and annual targets. All fixtures are generated in the browser; no account rows, tokens, jobs or files are inserted on the server. Mock history items link to an explanation page rather than pretending a real video exists.

The yellow banner identifies the mode. Publishing, generation, account connection and uploads are blocked; even legacy Studio localStorage preferences are isolated from real drafts/keys. Annual plan edits are saved in the tab's sessionStorage only. “กลับข้อมูลจริง” or `/dashboard?demo=0` exits. Clear the tab/session to discard its demo plans. Use `npm run test:demo` to verify fixture consistency and the request boundary.

## Content formats, music and visual presentation

Channels now separate **content type** (narration, story, tutorial, review, chat, vocal music, instrumental music) from **visual presentation** (stickman, illustration with captions, chat bubbles). Profile settings and Automation use the same channel choice. Existing queued runs keep their original format snapshot. The catalog includes music and instrumental templates (12 genres × 3 platforms).

Illustration mode draws full-screen AI-authored SVG artwork with a slow camera move and ordinary captions, without a stickman presenter. This is illustrated motion, **not** photorealistic video generation, image-to-video, or a stock-photo search. Chat mode displays timed message bubbles with a `speaker` field on each script line. Studio preserves and edits speakers; the current speech engine uses its configured narration voice, not independently cloned actor voices. Studio also offers the visual selector and matching preview.

For music, select a music channel → its Automation tab. Choose genre, mood, instruments, target duration (30–300 seconds) and BPM, then add a topic. Claude writes an original music brief, lyrics (vocal mode only), and an illustrated scene plan. Instrumental mode forcibly clears lyrics, requests `is_instrumental: true`, and never calls speech TTS. You can disable captions completely. Actual track duration comes from ffprobe; requested duration/BPM are model instructions rather than guaranteed controls. Maximum accepted track duration is 600 seconds.

The outbound worker's implemented music adapter is MiniMax Music (`music-3.0` by default). As documented by MiniMax, **new users cannot enable the paid music APIs from August 20, 2026; existing eligible paying accounts can continue**. Verify eligibility before configuring it. This integration does not imply Suno support or a workaround for provider access restrictions. Official reference: https://platform.minimax.io/docs/api-reference/music-generation

On an eligible worker, put the music API key in a private file and configure:

```sh
chmod 600 /absolute/path/minimax-music.key
MINIMAX_MUSIC_KEY_FILE=/absolute/path/minimax-music.key \
KANG_SERVER_URL=https://key8.orgpert.com \
KANG_WORKER_TOKEN_FILE=/absolute/path/worker.token \
npm run worker
```

`MINIMAX_MUSIC_API_KEY` is also supported as an environment variable; never enter it in a channel's social access-token field. `MINIMAX_MUSIC_MODEL` selects another documented model your account can use. A worker without music configuration leaves music jobs waiting rather than substituting spoken narration. The provider secret stays on the worker; only capability status is sent to the server.

Audio is cached by the requested composition. A `.pending` marker prevents automatic repeat charges after an ambiguous network failure; music failures and expired music leases require review. Check the provider/billing before removing a pending marker from the local worker job directory and retrying. Generation is not called in unit tests.

All music videos require review before publishing, even if the channel's mode is auto. Preview the music brief, lyrics and scene plan from the run card. Music captions label scenes; they are **not word-aligned lyrics or karaoke**. Scene durations are proportional to the returned audio duration, not beat detection. The worker uses the generated music as the main soundtrack without TTS or background-music ducking. Finished history includes the MP4, readable lyrics/brief and a downloadable M4A extracted from the rendered video. The seven-day history expiry applies to this audio download too. Hook experiments used for narrated clips are disabled for music.

Demo now includes vocal music, instrumental music and chat channels in addition to the original six. Demo audio remains fictional; no music API request is made from Demo.

### Type workspaces and token costs

`/create/stickman`, `/create/kids`, `/create/illustration`, `/create/music`, and
`/create/chat` show matching channels, latest publications, pending queues and a
monthly publication calendar in the viewer's local timezone. They link to Studio
or music production to create another clip. Kids templates default to story content,
storybook illustrations, ages 3–6, review mode and made-for-kids enabled.

New script, art and music-plan AI calls persist provider usage in `token_usage`.
Rendered jobs snapshot cumulative project usage, including regeneration/retries;
several renders from the same project share upstream costs, so do not sum their
snapshots as independent bills. Unknown usage stays unknown, including old clips.
API estimates use standard global list prices from
https://platform.claude.com/docs/en/about-claude/pricing (checked 2026-11-11).
Unknown model prices remain unavailable. Claude CLI reports API-equivalent cost;
this is not an additional charge or allocation of the subscription bill.

`COST_USD_THB=35` is an explicit **planning assumption**, not a live exchange rate.
Change it in the server environment to your accounting rate; each call retains its
rate and creation timestamp. Estimates exclude tax, FX/card fees, speech synthesis,
music-provider charges and rendering. Restart a local helper after updating
`mac/helper.js` to enable JSON usage reporting; old helpers still work but cannot
report tokens. No paid calls are needed to validate this feature.

### Daily queues, type tabs and the assistant

Type workspaces now have four tabs: latest clips, posting queue (including jobs in
production), publication calendar and settings. Project buttons open Studio in a
same-origin dialog; the embedded editor hides its sidebar. Daily cadence presets
are 3 slots (09/14/19), 4 (09/12/16/20) or 5 (08/11/14/17/20), in each channel's
configured timezone. Custom times must be unique and at least two hours apart.
Saving cadence updates the production cap and a two-day minimum buffer, preserves
existing queued posts, budget, review/publication mode and enabled state. Channels
without an existing schedule default to four slots; existing schedules require
saving the new cadence. The generation button saves the visible cadence and then
uses the existing topic/script/art/worker/review pipeline. Repeated production
requires enabling refill in the channel automation settings. Insufficient funds,
missing AI access and offline/music-incapable workers are surfaced, not bypassed.

The floating assistant uses the existing Claude connection. It can summarize the
owner's channel/queue state and propose generation, daily cadence, emergency stop
or navigation. It cannot publish directly, execute arbitrary shell commands, edit
credentials or access another owner's channels. Mutation proposals require an
explicit execute button in chat, expire after 15 minutes, and are stored durably
with pending/running/done/failed state. Repeated execution of a completed action
returns the previous result. Interrupted actions remain running for manual status
review; they are never replayed automatically. Chat and action records are in the
automation SQLite database. Model responses and channel names are rendered as text.
Chat usage is not allocated to a clip's generation cost snapshot.

### Channel-first workspaces and weekday/weekend cadence

Each type workspace now starts with channel identity cards (initial avatar and
inline platform logo). Selecting a channel scopes all four tabs, creation links,
production settings and calendar to that channel, retaining the channel in the URL.
Empty types show clearly marked browser-only sample channels; generation controls
are disabled for them. Empty clip areas use local illustrated sample covers and
sample cards. Samples never create social posts, projects or paid generation jobs.

The weekday/weekend cadence option uses 09:00, 14:00, 19:00 on Monday–Friday and
08:00, 11:00, 14:00, 17:00, 20:00 on Saturday–Sunday in the channel timezone.
Saving this option persists `posting.weekend` with its own slots and daily cap;
queue allocation and annual planning respect both schedules. Existing posts keep
their original timestamps. The calendar fills empty display slots with marked
samples, capped at 3/5 entries unless the day already contains more real records.
Clicking any calendar item opens the clip dialog; published clips play their saved
video when available, otherwise offer the existing platform URL. Samples preview
the cover only and explicitly say no real video/audio was generated.

### Brands, history, posting strip and voice assistant

A `social_groups` record is a parent brand. Its `social_channels` children retain
separate platform names, credentials, schedules and IDs. New multi-platform brand
creation shares a group ID; profile editing can move an account into an owned group
that does not already contain that platform. Template instantiation reuses the
parent group across platforms. Existing unrelated accounts are not merged merely
because their names match. The type picker renders one parent card with nested
platform account buttons. Empty type workspaces show five explicitly sample brands,
each with three differently named platform accounts.

Legacy jobs without presentation metadata default to stickman. Real clips without
a channel remain visible in their type workspace and are labelled as unassigned;
they are not replaced by examples. Sticky demo mode is cleared on the stickman
workspace unless `demo=1` is explicitly requested. The five-position posting strip
shows two older posts, latest publication in position 3, then two pending posts.
Stock counts are scoped to the parent brand, excluding used and expired clips.

English teaching is a content category with a dedicated submenu, Thai A1–A2 learner
template and instructional content using illustrated scenes. New art requests draw
fresh by default (explicit `fresh:false` permits reuse). Prompts require story-specific
settings and varied framing, and exact duplicate SVGs within a generation are rejected.
Already rendered clips are not silently regenerated.

Sample clips use a stable, distinct five-clip set per sample brand with local SVG
covers. Empty historical calendar slots show a green check labelled as sample
publication, never a real success record. Actual statuses still come from stored posts.

The assistant now has an animated SVG character with listening/thinking/speaking
states. Browser speech recognition sends final utterances to the existing Claude
chat endpoint; browser speech synthesis reads the response. This is turn-based voice,
not full-duplex or streaming model audio: latency includes model response time.
Microphone support and Thai voice quality depend on the browser/device; typing is
always available. Microphone capture starts only on the voice button, and stops
when the dialog closes or the page is hidden. Readiness, permission failures and
unsupported recognition are displayed. Voice requests still propose actions for
explicit execution in chat; they cannot bypass the server action allowlist.
