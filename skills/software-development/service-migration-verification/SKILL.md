---
name: service-migration-verification
description: "Use when relocating services; verify live runtime state."
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [migration, services, runtime-verification, state, windows, operations]
---

# Service Migration Verification

Use this skill when relocating a stateful application or service to another disk, directory, host, profile, or environment.

## Core rule

A copied directory and updated configuration are not proof of a completed migration. Prove all three layers independently:

1. **Persistent configuration** — the setting that future processes will read.
2. **Filesystem state** — required data and runtime artifacts exist at the destination.
3. **Live runtime state** — the currently running process actually uses the destination and remains healthy.

Do not report success until the live process has been checked.

## Workflow

1. Identify the authoritative home/data variable and the service's process owner.
2. Inventory the source and destination, including databases, sessions, secrets, logs, and locks.
3. Stop or quiesce writers before the final synchronization. If that cannot be done, explicitly treat the copy as potentially inconsistent.
4. Copy using a tool that preserves files and handles the platform's path semantics.
5. Verify required destination items and, where practical, compare hashes or database integrity.
6. Update the persistent environment/configuration using the application's supported mechanism.
7. Start the service from the destination environment.
8. Verify the live process:
   - executable and command line;
   - process environment, especially the data/home variable;
   - PID/state metadata, parsed as structured data rather than copied blindly;
   - a fresh runtime-generated artifact under the destination;
   - service health and client connectivity.
9. Only after a successful verification window, propose deleting the old copy.

## Windows path-residue diagnostic

When a service was reportedly moved to another drive but the old home directory remains, distinguish an active home from a stale copy before deleting anything:

1. Check both candidate directories for existence, reparse-point status, and resolved target; a real directory on C is not automatically the active installation.
2. Compare destination and source configuration, but treat differences only as clues—not proof of which instance is live.
3. Inspect the running process command line, executable path, parent process, and environment/home variable from a newly launched or live process. Also inspect current PID/state and lock files.
4. Confirm the active instance creates a fresh log/cache/session artifact under the destination and that client connectivity remains healthy.
5. Only then quarantine or delete the old directory. Preserve a backup of secrets, auth, session database, and configuration until the verification window passes.

A leftover `C:\Users\\<user>\\AppData\\Local\\hermes` directory may be a legacy Hermes home even when the working home is `E:\hermes`; its presence alone does not show that Hermes is still using C. Never claim the destination is active solely because its config looks newer or differs from the source.


For Windows Telegram bots, workers, or polling services, verify the process tree before and after a restart. A healthy child process is not sufficient if another launcher (uv, a terminal supervisor, Startup, Task Scheduler, or a service wrapper) can recreate a duplicate. Enumerate command lines, parent PIDs, and executable paths; group by logical service identity rather than interpreter path alone.

Use one authoritative launcher. Prefer a supervisor that starts each logical bot exactly once, redirects stdout/stderr to per-service logs, restarts only its own exited child, and is registered in one autostart location. Before starting it, stop both existing children and their launcher parents. After startup, wait through at least one polling interval and confirm exactly one process per bot plus absence of `Conflict: terminated by other getUpdates request` in fresh logs.

Do not treat a background shell command as a durable service: on Windows, `terminal(background=True)` may create Bash and interpreter descendants that outlive the tool session or be restarted by another wrapper. Record the actual parent chain and use `taskkill /T` or the owning supervisor to stop the tree.

## Cloudflare frontend delivery and DNS verification

When a frontend is moved between a Pages hostname and a `workers.dev` static-assets fallback, verify the delivery boundary separately from application code:

1. Test the exact public hostname from the affected client network and through an independent resolver such as DNS-over-HTTPS. `ERR_NAME_NOT_RESOLVED` means DNS failed before HTML, JavaScript, CSP, or CORS can execute.
2. If the hostname resolves through an independent resolver but not the client/VPN DNS, do not rewrite application code or claim a Pages deployment failure. Check VPN/proxy/DNS behavior and provide a working first-party fallback hostname if one exists.
3. Compare the affected device and a working device using the same VPN; phones and PCs may use different DNS stacks, split tunneling, proxy settings, or cached DNS, so "same VPN" does not prove the same network path.
4. If the fallback is used in a Telegram WebApp button, update the authoritative bot URL and restart the one supervisor only after tests pass. Existing Telegram messages retain the old WebApp URL; send a fresh menu/message for verification.
5. Verify the fallback with an independent resolver and `curl --resolve`, then confirm HTTP 200 and a content marker. Verify API CORS separately with an `OPTIONS` request whose `Origin` is the actual frontend origin.
6. Record which hostname is canonical and which is fallback. Do not silently replace a canonical Pages domain merely because the current machine's resolver cannot resolve it; make the fallback intentional and reversible.

For security changes that add a CORS allowlist or CSP, inspect every deployed frontend origin (Pages, static Worker, admin Worker). A missing allowlist entry produces browser-level `Failed to fetch`/`Load failed`, while DNS failure produces `ERR_NAME_NOT_RESOLVED`; these are distinct layers and must be diagnosed separately.

## Pitfalls

- A successful Wrangler upload does not prove the hostname is resolvable from the user's PC.
- A live HTTP 200 from an independent resolver does not disprove a client-side VPN/DNS failure.
- Do not fix a DNS-layer outage by changing CORS or JavaScript; use a verified fallback or repair DNS routing.
- Do not report a Telegram URL change as live until the supervisor has restarted and a fresh Telegram message has been sent.

Before beginning a migration from a laptop to cloud hosting, do not create accounts, deploy, or move production data until the target architecture is agreed. State separately:

1. which service is a long-running process (for example, polling/webhook Telegram workers);
2. which components are managed storage or short-lived serverless endpoints;
3. the authority boundaries for existing databases and files;
4. the intended hosting account and verify the currently authenticated CLI account before any deploy;
5. the first reversible migration slice and its rollback path.

For Python Telegram bots with multiple long-running processes, do not assume a serverless Worker is a direct substitute for a worker host. Verify the provider's execution lifecycle and plan a durable worker/container runtime separately from managed database, queue, storage, and public API services.

## Pitfalls

- An environment variable changed in the registry affects new processes, not an already-running process.
- A status command launched with a new environment can still report an old service if it discovers an existing PID/state record.
- A copied PID or lock file can look current while still naming the old process and old home.
- Do not read a JSON PID/state file as if its entire contents were a numeric PID; parse the `pid` field.
- Do not infer active ownership from file modification times alone; inspect the live process.
- If a restart script has not been observed to stop the old process and start the new one, call the migration unverified.

## Verification evidence

Record exact paths and values from tools, not assumptions. A strong final check includes:

- persistent variable resolves to the destination;
- destination config is selected by a new process;
- live process environment points to destination;
- live process executable/command line points to destination;
- service reports healthy and the destination receives a fresh artifact.

See `references/windows-hermes-example.md` for the Windows-specific evidence pattern discovered during a Hermes relocation. For Telegram moderation workflows, also consult `references/telegram-cross-bot-media.md` and `references/telegram-moderation-callbacks.md` for cross-bot media handoff and callback side-effect handling.
