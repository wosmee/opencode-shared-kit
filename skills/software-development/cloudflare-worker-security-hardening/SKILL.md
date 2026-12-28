---
name: cloudflare-worker-security-hardening
description: Use when hardening or testing a Cloudflare/D1 worker.
version: 0.1.0
platforms: [windows]
author: hermes-curator
license: MIT
metadata:
  hermes:
    tags: [cloudflare, d1, workers, security, vitest]
    related_skills: [nails-test-environment, <PROJECT>-website-feature-release]
---

# Cloudflare Worker / D1 Security Hardening

## When to Use
Load when adding auth guards, rate limits, quotas, idempotency, or cron/scheduled cleanup to a Cloudflare Worker backed by D1 — or when writing/fixing vitest tests for such a worker (dbMock patterns, enforceRateLimit semantics).

Class playbook for hardening a pure-JS Cloudflare Worker backed by D1 (auth guards, rate limiting, quotas, cron cleanup) and validating with vitest. Concrete <PROJECT> session detail lives in `references/<PROJECT>-worker-session.md`. Deprecated feature removal commands and checks live in `references/feature-removal.md`.

## Patterns that work
1. **Rate limits via conditional INSERT**: one atomic batched statement — `INSERT INTO request_rate_limits SELECT ?,?,? WHERE (SELECT COUNT(*) ... created_at>=datetime('now',?)) < ?`. Falsy `meta.changes` from the batch means BLOCKED.
2. **Split user/IP checks** (`user:` subject first, then `ip:` from `CF-Connecting-IP`) so NAT offices don't collide while per-user caps stay tight.
3. **Quota guards**: `SELECT COUNT(*) AS count FROM <table> WHERE owner=?` before insert; compare `(row?.count || 0)` so mock objects without `.count` pass through honestly.
4. **Cron cleanup** via `export default { fetch, async scheduled(event, env, ctx) { await env.DB.batch([...]) } }` + `[triggers] crons` in wrangler.toml + an index migration for every column pair you filter on.
5. **One-time side effects need a flag column**: refund-once uses `refunded=0/1`; do expiry UPDATE → entitlement increment → flag flip all in ONE batch so partial failure can't double-refund.

## Pitfalls
- **SQLite CHECK constraints can't be altered.** Adding a new status value ('expired') or column requires a table rebuild migration (create `_new`, copy, drop, rename, re-create indexes), not ALTER.
- **Pass `request` explicitly to response helpers.** A module-global "current request" stashed in `fetch()` bleeds headers across concurrent invocations. When removing it, bulk-inserting the extra arg into single-arg calls shifts it into the `status` parameter slot — re-verify positions after scripted transforms.
- **Webhook flood protection returns `{ok:true}, 200`** on rate-limit exceed (never 4xx — providers retry/replay on those), and critical alerting should fire only on >=500 responses, not 4xx mismatches.
- **Telegram initData freshness**: after HMAC verify, parse `auth_date` (Unix seconds); missing/non-numeric or older than a short max age (900s) = reject. Existing fixtures signed with `auth_date:"1"` become stale — regenerate signatures fresh at test time.
- **Internal route guards must whitelist bot-only callbacks by path suffix**, e.g. allow `/refund` through the unauthenticated guard because it self-verifies a bot HMAC token.

## Production Worker + Pages Delivery

When a change spans a Cloudflare Worker API and a Pages frontend, deploy only after local gates pass, then verify the live user path rather than trusting deploy output. Read the frontend's authoritative API/site URL before deployment; publish the Pages project and branch that the application actually uses, not a fallback Worker or an unrelated preview. Apply D1 migrations to the intended remote database and query production state afterward. Verify, in order: Worker health and representative API responses, protected-route denial without credentials, Pages HTML and referenced asset URLs, security headers, and the complete entry path from the bot/application URL through the live frontend to the user action. Record immutable deployment identifiers and verified results in the existing project notes only after rereading the shared-vault protocol; never record secrets.

For a reusable command/checklist covering this gate, see `references/production-delivery-verification.md`.

## Removing Deprecated D1-Backed Features

When a user-facing feature is retired, remove its Worker routes/helpers and feature-specific rate-limit scopes, then add a new forward-only migration. Drop child tables before parent tables, clean stale rate-limit rows, apply remotely, and verify with `SELECT name FROM sqlite_master ...`. Treat a successful dry-run as preflight only; deploy and query production separately. For a complete cross-layer removal (client UI, generated assets, legal text, live grep), follow the release skill's deprecation-removal checklist.

- `dbMock.batch()` MUST return `[{ meta: { changes: 1 } }]` per statement; returning `[]` makes every rate-limited endpoint silently 429 before the code under test runs.
- Rate-limit scope/window/limit are BIND args, not SQL literals — assert on captured bind args, not `sql.includes("'scope'")`.
- Mocks whose `first()` returns a truthy object for every query break COUNT(*) guards; match specific SQL, return `null` otherwise.
- Stateful mocks (mark order paid) must key off the specific statement in the batch, not fire on any batch call.
- Verify with `node --check src/index.js && npm test`; run targeted files during work, full suite once at the end.