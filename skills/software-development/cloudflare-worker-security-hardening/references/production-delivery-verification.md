# Production delivery verification

Use this when one change ships both a Cloudflare Worker and a Pages frontend.

## Gate sequence

1. **Discover the authoritative route.** Read the application/bot configuration and identify the exact public frontend URL, Worker URL, Pages project, and branch. Do not infer them from a Wrangler file, an old note, or a fallback Worker hostname.
2. **Freeze the release input.** Confirm the intended Git revision, clean/understood working tree, build inputs, Wrangler project/account configuration, and migration files. Keep deployment secrets in the environment; never print them.
3. **Run local gates.** Run the project's typecheck, lint, targeted tests, full tests, production build, and `git diff --check` as applicable. Treat a successful build as necessary but not sufficient.
4. **Apply database changes deliberately.** Inspect migration order and target database; apply remote D1 migrations only to the intended environment. Re-query schema and critical invariants after migration; a dry run is not production proof.
5. **Deploy the API.** Deploy the Worker with the intended name/environment. Capture the deployment identifier from tool output without exposing credentials.
6. **Deploy the frontend.** Build from the verified source, then deploy the exact Pages project and branch discovered in step 1. Do not use a preview or fallback Worker as a substitute for Pages.
7. **Verify live layers.** Check all of the following against production:
   - health endpoint returns the expected success payload;
   - one representative public API response is valid;
   - a protected endpoint denies an unauthenticated request;
   - the Pages origin serves the new HTML and every critical referenced JS/CSS asset;
   - security headers (at minimum CSP/HSTS where configured) are present and match policy;
   - migrated tables, indexes, and cleanup invariants match expectations.
8. **Verify the user journey.** Start from the URL the bot or application actually presents, follow the live HTML/JS to the API, and exercise the smallest safe user-visible action. A deployment is incomplete if only the Worker or only the Pages origin was checked.
9. **Persist the result.** After verifying, update the existing project/status note and append one journal line per changed note according to `collaborative-vault-editing`. Include revision/deployment IDs, URLs, checks, and limitations; redact all secrets. Reread the note and journal tail before reporting.

## Pitfalls

- **Never publish the domain you happened to open during testing.** The application may read a different URL from its runtime configuration, so verify the source of truth first.
- **Never call a successful deploy command a release.** Cloudflare can accept a deployment while the bot still points at stale HTML, stale assets, or a fallback hostname; verify the full path.
- **Never report totals from mixed probes.** Re-fetch or parse programmatically if a claimed count, endpoint list, or migration invariant does not match the enumerated evidence.
- **Never use destructive Telegram or account E2E as a smoke test by default.** Prefer health, representative read-only API checks, auth-denial checks, and a controlled non-destructive path unless the user explicitly approves destructive testing.
