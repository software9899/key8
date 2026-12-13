# Stock token/budget optimizer

Open `/automation` → **เติมสต็อกจากงบ / โควตาที่เหลือ**. New installations default
to **disabled scheduling** and **dry run**. Save an explicit daily time in
Asia/Bangkok and production consent before enabling real scheduled work.
The application must remain running; missed days are not backfilled. Each due
day is attempted once, with a report visible in this panel. Pausing switches
back to dry run and disables new daily attempts. The existing **หยุดทั้งหมด**
button also stops production and holds unsent posts.

The operator is deterministic JavaScript and consumes no LLM tokens. It does
not select or assume availability of any model mentioned in the blueprint.
Writing and production use the owner's existing connection and online worker.
The owner must connect AI at `/studio`, start a worker, enable target channels
in `prepare` or `review` mode, and set the owner/channel daily budgets first.
Music and auto-publishing channels are excluded from this economical workflow.

## Sources and calculation

- `budget_api`: configured owner budget minus today's actual costs where known,
  otherwise reserved costs. This is **not** remaining Claude/ChatGPT tokens.
- `manual_cap`: a user-specified daily allowance, capped by the owner budget;
  consumption uses the same actual/reserved ledger, never a fabricated usage %.
- `provider_usage`: a replaceable adapter accepts a verified normalized snapshot
  (`remainingPct`, `remainingBudgetThb`, `observedAt`, `resetAt`, `verified`) from
  the private `optimizer_provider_quota` store. No provider reader is installed
  by default. Missing, future-dated, expired or >15-minute-old observations block
  production. Do not populate this store from guessed subscription limits.
- `unverifiedPolicy: budget_only` explicitly falls back to the configured budget
  and labels the report accordingly; the default is `stop`.

The planner preserves `safetyFloorPct`, includes topic-planning overhead, and
shares the owner allowance across channels. It caps each allocation by remaining
daily clips, channel budget, buffer gap (including in-progress/reserved work),
and the 14-job queue limit. Failed/cancelled attempts still count toward today's
production cap. Channels with the least stock coverage are considered first.
The supplied channel order breaks ties. At 25–50% remaining, the global cap is
2; above 50% it is 5, further restricted by `maxClipsPerRun` and all other limits.

`kit` forces stock runs to stickman/chat graphics with no drawing call. `reuse`
uses only existing images from this owner's projects with exactly matching scene
labels; unmatched scenes fall back to graphics. Neither mode generates new SVGs.
Channel visual settings remain unchanged for normal work.

Every stock run has an immutable `stock_only` marker and settings snapshot.
Even if channel mode changes to auto later, it must wait for explicit human
approval. The optimizer never invokes the approval or social-post endpoints.
Local servers with normal background jobs disabled advance only marked stock
runs, leaving the existing general automation queue untouched.

## API and CLI

Owner authorization is required for every `/api/optimizer` endpoint:

- `GET /api/optimizer`: settings, readiness, preview, recent reports/executions.
- `PUT /api/optimizer/config`: validated settings; `consent: true` for scheduling
  or disabling dry-run mode.
- `POST /api/optimizer/run`: `{ "dryRun": true }` previews. Real execution needs
  saved `dryRun: false` and `{ "dryRun": false, "confirmed": true }`.
- `POST /api/optimizer/pause`: disable scheduling and return to dry run.
- `POST /api/automation/stop`: `{ "stopped": true }` emergency stop.

Set `KANG_API_KEY` or `KANG_SESSION_COOKIE` through the environment/secret store.
Never place these in a config file or command committed to Git.

```sh
npm run optimizer -- --status
npm run optimizer -- --dry-run
npm run optimizer -- --configure /path/to/optimizer-config.json
npm run optimizer -- --execute
npm run optimizer -- --stop
```

The CLI defaults to `http://localhost:8787` (`KANG_SERVER_URL` overrides it).
It supports HTTPS remote origins and loopback HTTP only, never redirects with
credentials, and does not retry failed requests. A 401 or an unavailable AI flag
stops execution. The web panel requires both the server AI flag and the authenticated owner connection to be ready.

The modular API client also exposes health/dashboard/channel/settings/prepare
methods. A direct stock prepare requires a validated day, reservation ceiling
and visual mode and uses the same server safeguards and channel/day idempotency.
Prefer `/api/optimizer/run`, which additionally coordinates the whole-owner
budget and daily run lock.

## Example config (preview only)

```json
{
  "enabled": false,
  "dryRun": true,
  "timezone": "Asia/Bangkok",
  "runAt": null,
  "quotaSource": "budget_api",
  "thresholds": { "minRemainingPct": 25, "highRemainingPct": 50 },
  "safetyFloorPct": 25,
  "maxClipsPerRun": 5,
  "economyVisualMode": "kit",
  "targetChannels": "auto_by_lowest_stock"
}
```

## Recovery and validation

SQLite transactions persist owner/day and channel/day attempts **before** an AI
call. Concurrent requests cannot create a second batch. If a process stops or
provider call fails mid-run, the attempt stays recorded and requires inspection;
it is not automatically replayed that day. Preview runs never consume the real
execution lock. Scheduling attempts (including blocked/dry runs) also run once
per day to prevent repeated alerts or spending after an error.

The budget is a reservation ceiling, not a guarantee about provider billing.
Record actual costs through the existing costs API. Reports distinguish queued
clips from finished clips; technical QA cannot establish factual correctness.

Run `node --test test/optimizer.test.js test/automation.test.js`. Tests use local
fixtures and mock production; they do not publish or spend AI credits. Before
real rollout, preview the owner's configuration and produce one approved pilot
clip with `maxClipsPerRun: 1`, then inspect actual token usage and video quality.
