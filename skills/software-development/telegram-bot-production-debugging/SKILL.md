---
name: telegram-bot-production-debugging
description: "Use when debugging multi-token Telegram bot delivery."
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [windows, linux, macos]
metadata:
  hermes:
    tags: [telegram, bots, debugging, notifications, polling, production]
---

# Telegram Bot Production Debugging

## When to Use

Use when a Telegram system has separate user and moderator bots, or when approval/support outcomes are saved but not delivered.

## Purpose

Use this class-level workflow when a Telegram bot appears to save state correctly but users do not receive confirmations, support replies, or moderation outcomes—especially when the system has a main user bot and separate admin/reviewer bots.

## Core invariant

A successful database mutation is not proof of successful user communication. Verify the complete path:

`user action → persistence → notification dispatch → correct bot token → Telegram send → user-visible delivery`

For moderator workflows, do not rely on `/start` as a refresh mechanism. After the request is committed, dispatch a real-time notification to the configured moderator chat using the token belonging to the relevant review bot, and include the action keyboard in that same message. Keep persistence and notification separate: a send failure must be logged and surfaced without rolling back the saved request.

## Workflow

1. **Resolve which bot system and exact bot identity the user means before inspecting health.** Where a messaging gateway and product-specific Telegram bots coexist, a request such as "start the bots" normally concerns the product bots in the active project context, not the Hermes gateway. Locate the project supervisor and expected bot modules first. If the user names bots by their *display names or labels* rather than a project (for example, “the X and Y bots”), do a name/configuration lookup across candidate bot projects before assuming the most recently active project. Before launching, map every candidate configured token to its public `getMe().result.username` and verify it matches any username/link the user supplied; never substitute a nearby project’s configured token based on a loose name match. Gateway health is not evidence that application bots are running.
2. **Map bot ownership before changing code.** List every bot process, its token environment variable, and its responsibilities. Distinguish polling from outbound sends.
3. **Trace the recipient identifier.** Confirm the stored Telegram user ID is the intended recipient and is not a chat ID belonging to another context.
3. **Trace token selection.** User-facing messages must be sent through the main user bot token. A reviewer bot token may not be able to message a user who never opened that reviewer bot, producing `Chat not found`.
4. **Check polling topology.** There must be exactly one active polling process per bot token. Duplicate supervisors or manually launched children cause `Conflict: terminated by other getUpdates request`, which can lose or reorder updates. On Windows, inspect the full process tree and parent PIDs: a second launcher may invoke the same script through a different interpreter (for example, `uv`), creating a second supervisor and a second child set even when the canonical launcher looks healthy.
5. **Build a narrow regression test.** Test token selection and error handling independently from Telegram network calls. Prefer an injectable sender or a small wrapper such as `send_user_notification`.
6. **Implement the smallest root-cause fix.** Keep persistence and notification separate, but ensure notification uses the main token. If persistence commits before sending, surface delivery failure to the moderator and log it clearly.
7. **Handle command and callback entry points separately.** A helper shared by `/command` handlers and inline callback handlers must not assume `update.callback_query` exists. Branch explicitly: callback flows may edit or delete the originating message; command flows must reply through `update.message`. Regression-test both empty and populated states, since empty states often retain callback-only helper calls.
8. **Restart the actual service supervisor.** Do not assume editing source updates running processes. Stop duplicate supervisors and children, start one canonical supervisor, then inspect the process list.
9. **Verify from fresh logs.** Look for startup markers, polling conflicts, `Chat not found`, and send exceptions. A clean startup is necessary but insufficient; exercise the relevant handler when possible.
10. **Validate routing before blaming bot code.** Probe `getMe` for every configured bot token using the intended network path. If the host's system VPN already gives direct Telegram access, make an application proxy opt-in with `TELEGRAM_PROXY_URL`; do not silently require a hard-coded local proxy. Apply the same request-construction policy to the main bot, reviewer bots, and outbound notification clients.

## Windows shell and supervisor pitfalls

- A tracked background command launched through Git Bash may report `exit code 1` or `bash: no job control in this shell` when the wrapper shell exits, even while the supervisor and its child processes remain alive. Treat the notification as an event to investigate, not proof that all bots stopped.
- Verify native Windows PIDs with `wmic process get ProcessId,ParentProcessId,CommandLine`; do not rely only on `ps` PIDs or the terminal process handle.
- Inspect the full parent-child tree and group by logical module. The healthy topology is one `start_three_bots.py` supervisor plus exactly one `app.bot`, one `app.master_review_bot`, and one `app.support_review_bot` child.
- Confirm stability across at least one polling interval, then call `getMe` for every configured token without printing tokens. A live process alone does not prove Telegram connectivity.
- Test the duplicate-launch guard while the canonical supervisor is alive. A second launch must exit non-zero with the mutex message, and this is expected healthy behavior.
- When restarting, stop the native supervisor tree with `taskkill /PID <supervisor_pid> /T /F`, wait for descendants to disappear, then launch one canonical supervisor. Do not kill all `python.exe` processes.
- Historical logs can contain old duplicate-polling and network errors. Check entries after the latest supervisor start timestamp before attributing them to the current runtime.
- The `<PROJECT_DIR>/.venv311/Scripts/python.exe` launcher is a wrapper that starts the real `uv` Python interpreter. In the Windows process tree, this appears as paired parent/child interpreter processes for the supervisor and for each bot module. Treat that pair as one logical supervisor or bot, not as duplicate polling. A healthy <PROJECT> tree is therefore one logical `start_three_bots.py` chain plus three logical module chains.
- A tracked background shell can report `exit code 1` with `bash: no job control in this shell` while the native supervisor and all children remain alive. Use the tracked-process state, native `wmic` parent-PID tree, fresh log markers, and `getMe` to determine health; do not restart solely because of that wrapper notification.
- In this Hermes Windows environment, a launch through `terminal(background=true)` may create a tracked Git-Bash wrapper around the real supervisor. Its exit notification can be stale or wrapper-level. Before restarting, identify the logical supervisor by its native child set, not by every process whose command line contains `start_three_bots.py`; exclude diagnostic `python -c` commands and wrapper shells. A healthy result is exactly one logical supervisor plus one logical child for each configured bot token. If a second launch was attempted, stop only the extra tree by its known native PID, wait for all descendants to disappear, then start one canonical supervisor.
- Bot log files are named from the module basename (`bot.log`, `master_review_bot.log`, `support_review_bot.log`), not `app.bot.log`. Always inspect the actual paths and read entries after the latest `--- start` marker; historical `Conflict` and network errors are not evidence of current failure.
- Before reporting supervisor health, inspect its declared module list and verify one logical child chain for **every** configured module. Legacy names, mutex identifiers, or messages such as “three bots” can remain after a new auxiliary bot is added and must not determine the reported count.
- For a concise operator request such as “start the bots”, use the one canonical supervisor: check its logical child set first, launch only if absent, wait briefly, then report the verified identities/count. Include auxiliary bots such as receipt/owner bots, not only the familiar user and reviewer bots.

## Load-test recipient preflight

Before a controlled bot stress test, separate **identity**, **delivery permission**, and **application capacity**:

1. Confirm every supplied test chat with the main bot token using `getChat`; this establishes that the ID is structurally valid and accessible to the bot API.
2. Send one clearly labelled, consented service message to each unique test account concurrently, and record only delivery status and latency. `getChat` success is **not** evidence that the user has not blocked the bot: `sendMessage` can still return `403`.
3. Exclude `403` recipients from delivery-capacity denominators and report them as an account-permission condition, not a bot throughput failure. Never repeatedly retry a blocked chat.
4. Only after that preflight succeeds, distribute any stateful/paid test actions across confirmed recipients. Keep checkout creation distinct from payment completion, and cap expensive AI actions as agreed before starting.

This validates the Telegram delivery boundary without confusing a blocked recipient with polling, handler, or queue saturation.

## Error interpretation

- **`Chat not found`**: usually wrong bot token/context or an invalid recipient ID; check token ownership first.
- **`Conflict: terminated by other getUpdates request`**: duplicate polling instances for the same token; fix process topology before debugging handler logic.
- **Database status changed but no message**: notification path failed or used the wrong bot; verify send result and catch delivery exceptions.

## Payment flows with Telegram Stars

For digital goods sold directly in Telegram, use the Stars flow rather than an external provider: create an order before issuing the invoice, send an invoice with currency `XTR`, an empty provider token, and `LabeledPrice` values in Stars. Register both `PreCheckoutQueryHandler` and a successful-payment message handler. In pre-checkout, validate the payload, recipient user ID, currency, amount, and pending order status; reject mismatches explicitly. Grant the entitlement only after `successful_payment`, never when the invoice is merely created or pre-checkout is accepted.

Persist a server-side order record with a unique payload, product type/name, charged Stars amount, user ID, and payment status. Snapshot the final price at order creation so role changes cannot alter an already-issued invoice. Role-based discounts must be calculated server-side and displayed as the resulting price, not trusted from callback data. Completion must be idempotent: a repeated Telegram update or retry for the same payload/payment charge must not grant the package or subscription twice. Prefer one database transaction that claims the pending order and grants the entitlement atomically; add a unique constraint for the external payment identifier where available.

Treat an issued invoice as a cancellable pending order. When the user explicitly cancels or leaves the purchase flow, atomically change that specific order from `pending` to `cancelled` while checking its owner, then remove the invoice message if Telegram permits it. Store the payload and invoice chat/message IDs in per-user session data immediately after `reply_invoice`. At `pre_checkout`, accept only the same user's still-pending order. This prevents a stale visible payment button from completing after the user chose another section.

For free trials, do not grant an entitlement simply on `/start` or when a user opens the generator. Display a clearly named explicit trial action and record that it was claimed. Generation must always attempt an atomic entitlement consumption immediately before the costly AI request; when no subscription allowance, paid package, or explicitly claimed trial generation remains, show the purchase path and do not call the AI provider.

A unit test should cover base and discounted prices, amount/user/payload validation, first completion, repeated completion, and cancellation of a pending order. Also test that a fresh account has zero available generations until it explicitly claims the trial. A real smoke test can verify `getMe`, bot startup, and invoice-handler registration, but a real successful purchase requires a user to approve a Stars payment. Do not report the payment path as fully end-to-end verified based only on imports and unit tests.

## Support attachments

When a user workflow accepts either text or photos, make the session state explicit and route a photo intended for support **before** the generic generation/upload photo handler. Do not let `generation_active` silently win over `support_active`.

- Persist an attachment path (or Telegram file ID where retention is intentional) on the support record using an additive, backwards-compatible schema migration; existing text-only requests must remain valid.
- Download the photo to a support-specific directory, create the request with its category and photo caption (use a clear fallback when absent), then notify the reviewer bot with the attachment plus its action card.
- When listing pending support requests, re-send a still-present attachment before the request card. If the initial download fails, restore the support session state so the user can retry instead of losing the draft.
- Add a narrow regression test that asserts the stored support request retains the attachment reference, and run the full project suite.

## Dependency extras and scheduled work

- Treat optional framework extras as production dependencies when application code relies on them. For `python-telegram-bot`, `Application.job_queue` is unavailable unless the environment installs `python-telegram-bot[job-queue]`; pin the extra in `requirements.txt`, not merely in an ad-hoc local install.
- During startup-log review, classify `No JobQueue set up` as functional degradation, not cosmetic noise: scheduled reconciliation, delayed dispatch, or periodic admin work is silently skipped when guarded by `if application.job_queue`.
- After changing dependencies, install into the exact service virtual environment, verify the runtime capability directly (for example, build a minimal `Application` and assert `bool(application.job_queue)`), then restart the real supervisor and confirm its fresh logs. Run the full suite afterward.

## WebApp generation modal scrolling

When a Telegram WebApp generation flow appends results after an async request, verify the modal's own scroll container—not the page behind it. A modal with `overflow: hidden` can appear correct before results exist, then route touch/wheel scrolling to the obscured document once the content exceeds the viewport.

Use a bounded modal with `max-height: calc(100dvh - 24px)`, `overflow-y: auto`, `overflow-x: hidden`, `overscroll-behavior: contain`, `-webkit-overflow-scrolling: touch`, and `touch-action: pan-y`. Keep inner content naturally sized rather than adding a second competing scroll container. Validate both before and after result rendering, including mobile touch behavior.

For <PROJECT> specifically, publish generated catalog assets to the exact Worker URL used by `WEB_CATALOG_URL`; a Pages deployment does not update the fallback Worker automatically. After deployment, fetch the live CSS/JS and confirm the modal rule is present, then run the project suite.


- Test that a Telegram send failure is visible to the moderator rather than reported as successfully delivered.
- For Stars payments, test server-side amount/user validation and idempotent entitlement granting.
- Run the project’s full test suite and syntax checks using the project virtual environment, not an unrelated global interpreter.
- After restart, verify one supervisor and one child per configured bot token.
- For real payment work, distinguish tested handler/business logic from a user-approved payment smoke test.

## Pitfalls

- Do not infer delivery from `review_*` returning successfully.
- Do not send user notifications with `context.bot` when that context belongs to a reviewer bot unless ownership is explicitly verified.
- Do not leave old manually started bot processes running after launching a supervisor.
- Do not report “fixed” based only on a source diff; require tests and runtime verification.

## Reference

See `references/multi-bot-notification-debugging.md` for the reusable failure pattern, evidence checklist, and verification recipe. For Windows supervisor process trees, mutex protection, duplicate launchers, and verification commands, see `references/windows-supervisor-single-instance.md`.
