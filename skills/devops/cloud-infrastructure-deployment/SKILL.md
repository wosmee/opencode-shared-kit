---
name: cloud-infrastructure-deployment
description: Use when moving local apps to managed cloud infrastructure.
version: 1.0.0
author: Hermes Agent
---

# Cloud Infrastructure Deployment

Use when moving an application from local execution to managed compute (for example Render) and/or adding a managed database or queue (for example Supabase).

## Core principles

1. **Map ownership before changing infrastructure.** Write down the authoritative system for every data class. Adding a cloud database must not silently become a migration.
2. **Confirm cost and service eligibility before the provider UI flow.** Establish whether the required process type (especially an always-on polling worker) is available on a no-cost plan, whether billing details are required to create it, and what keeps accruing charges. `autoDeploy: false` only disables automatic deploys; it does not make an active service free.
3. **Separate compute from data.** A worker platform runs processes; do not treat it as a durable data owner without an explicit backup and recovery design.
4. **Use least-privilege secrets.** Store real values only in the provider's environment configuration. Never place credentials in source, example files, documentation, queues, error records, or browser bundles.
5. **Start with one narrow workflow.** For a new queue, select one real job type and make it idempotent and observable before building generic handlers or migrating adjacent business domains.
6. **Prevent dual consumers during cutover.** For singleton external consumers such as Telegram polling, ensure the prior process is stopped and verified before the replacement begins processing.
7. **Prefer staged, reversible delivery.** Require a versioned source repository, a known-good rollback revision, staging verification where feasible, and an explicit production cutover check.

## Procedure

### 1. Inspect prerequisites and current topology

- Identify process entrypoints, runtime assumptions, environment loading, data stores, public endpoints, and existing tests.
- Confirm the source directory is a Git working copy before configuring Git-backed deployment. If it is not, establish a private repository first; do not deploy an untracked local folder as production source.
- Identify any local-only runtime paths (virtual environments, local log files, interactive prompts, OS-specific process creation) that cloud workers cannot rely on.

### 2. Create an architecture boundary note

Document:

- data/system ownership table;
- which services may access each secret;
- prohibited paths for credentials and browser clients;
- inbound delivery method and public endpoints;
- explicit scope exclusions;
- prerequisites and the rollback boundary.

Use the reference example in `references/<PROJECT>-render-supabase.md` as a pattern, not as a project-specific specification.

### 3. Establish configuration hygiene

- Expand `.env.example` with names and safe placeholders only.
- Keep `.env`, database files, generated outputs, and uploaded media ignored as appropriate.
- Verify that every current runtime variable has a documented placeholder.
- Scan newly added example/config/docs for non-empty assignments to names containing `TOKEN`, `KEY`, `SECRET`, or `PASSWORD`.

### 4. Make the runtime cloud-safe with TDD

Before changing a supervisor or service entrypoint:

1. Inventory the actual child-process list first. Treat an existing supervisor filename as legacy metadata, not evidence of its current scope: its name may say “three” while its module list starts four or more workers.
2. If the name is stale, schedule a dedicated rename before the cloud cutover: rename the entrypoint, update docstrings, service config, mutex/lock names, tests, runbooks, and every invocation. Do not refer to the process by the stale name in architecture or deployment instructions.
3. Add a failing test for missing required configuration without exposing values.
4. Add a failing test for SIGTERM/SIGINT and child-process shutdown.
5. Add a failing test for child failure/restart policy and log redaction.
6. Implement minimal foreground-process behavior: stdout/stderr logs, non-interactive startup, termination handling, and nonzero failure behavior where intentional.
7. Run targeted tests and the complete suite.

### Python polling-supervisor implementation details

For a Python supervisor destined for a managed Background Worker (such as Render):

- Invoke children with `[sys.executable, "-m", module]`; never hard-code a local virtual-environment interpreter path.
- Treat `os.environ` as the deployment configuration source. Let child applications optionally load a local `.env`, but the supervisor must not require the file to exist in cloud runtime.
- Validate required variable **names** before spawning any child. Error messages and structured fields may list names such as `TELEGRAM_BOT_TOKEN`, but must never interpolate their values.
- Emit one JSON object per event to stdout with a stable `event` and `level`, flushing each line. Useful events: `supervisor_started`, `child_started`, `child_exited`, `shutdown_requested`, `child_stopping`, `child_killing`, `supervisor_stopped`.
- Do not redirect children to local log files; inherit stdout/stderr so the provider captures both supervisor and child logs.
- Register SIGTERM and SIGINT before the main monitoring loop. The handler should only request shutdown (for example, set a `threading.Event`); the main loop must stop restarts and gracefully terminate every live child. Bound each wait and escalate to `kill()` only after timeout.
- Avoid Windows-only APIs (mutexes, `creationflags`, `ctypes.windll`) in the cloud entrypoint. A platform-specific local singleton guard should be a separately chosen mechanism, not a deployment requirement.
- Test the signal path without real child programs: replace `Popen`, capture handlers passed to `signal.signal`, invoke the captured SIGTERM handler, then assert every fake child was terminated and `main()` returns successfully. Also test a token-shaped synthetic value is redacted from JSON logs.

Do not carry a local virtual-environment executable path into a cloud start command. The provider runtime should invoke the project interpreter and install pinned dependencies from the repository.

### Render Blueprint and Python-version details

For a Render Blueprint (`render.yaml`) that launches a Python Background Worker:

- Declare the worker with `type: worker`, `runtime: python`, and explicit `buildCommand` / `startCommand`. A cloud-safe Python supervisor should start as `python tools/<supervisor>.py`, never through a local virtual-environment executable.
- Pin Python intentionally. Render accepts `PYTHON_VERSION` as an environment variable only when it has a fully-qualified release value (for example `3.11.11`); it should be the only non-secret `value` entry where the remaining `envVars` declare secrets.
- Declare required secrets with `key` and `sync: false`, never their values. Give the service only values used by its processes; exclude future queue/database credentials and unrelated importer configuration from a bot-only worker.
- Keep `autoDeploy: false` through the initial controlled cutover if an automatic restart could activate a singleton polling consumer unexpectedly.
- Parse and assert the Blueprint before handoff: worker type, runtime, start command, and absence of secret values. Run targeted supervisor tests with the project's intended interpreter; do not treat failures in an injected global tooling environment as deployment failures.
- Commit and push the Blueprint plus its cloud-safe supervisor before opening the provider dashboard, so import uses the reviewed revision. Record the pushed SHA for the later cutover check.
- In the provider UI, choose **Background Worker** for a singleton polling service, then connect the Git provider and choose the intended repository. Complete any authorization using the account that owns that repository. Do not trigger deployment while importing: retain `autoDeploy: false` and wait for explicit cutover approval after all secrets are configured.

### 5. Add managed queue/database only behind a contract

- Keep browser clients from direct queue access; server code enqueues and workers claim jobs.
- Make claim/complete/retry/stale-lock recovery atomic in the database (for PostgreSQL, typically RPC/functions plus row locking semantics), not a client-side select-then-update sequence.
- Require idempotency keys, safe correlation IDs, bounded retries, lease ownership, and secret redaction.
- Test concurrent claiming, completion ownership, retry delay, stale-lock recovery, and denied unauthenticated access in staging before production.

### 6. Deploy and cut over

- Use separate services for latency-sensitive request/bot handling and slow background work once the queue is proven.
- Maintain a service-specific secret inventory; do not give every service every credential.
- For a single-consumer cutover: confirm replacement revision and configuration, stop and verify old consumers, start the new service, smoke-test each consumer once, then monitor logs.
- Document emergency fallback as the inverse sequence: stop cloud consumer before restarting the old one.

### 7. Verify operations, not just deployment

Confirm logs, health evidence for worker processes, alerts, backup/restore expectations, secret rotation, and rollback commands. Exercise a staged rollback and at least one queue recovery path before calling the infrastructure production-ready.

## Common pitfalls

- Creating provider configuration before a private, versioned deployment source exists.
- Treating a queue database as a replacement for working business data without an approved migration.
- Running webhook and polling delivery concurrently for the same bot/update stream.
- Giving a service-role database key to a WebApp/browser.
- Starting both local and cloud pollers during cutover.
- Considering a worker healthy merely because it started, without an end-to-end controlled job or bot smoke test.

## Deliverables checklist

- [ ] Architecture boundary and secret inventory
- [ ] Safe `.env.example` and ignore rules
- [ ] Cloud-safe, tested process entrypoint
- [ ] Reproducible build/start configuration without embedded secrets
- [ ] Tested queue schema/RPC/access control (if applicable)
- [ ] Staging proof, production cutover procedure, rollback and operations runbook
