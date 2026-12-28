---
name: telegram-bot-feature-development
description: Use for multi-step Telegram bot features with callbacks.
version: 0.1.0
author: Hermes Agent
license: MIT
platforms: [windows]
metadata:
  hermes:
    tags: [Telegram, bots, callbacks, state, TDD, Windows]
    related_skills: [test-driven-development, telegram-bot-production-debugging]
---

# Telegram Bot Feature Development

Use this class-level skill when extending a Python Telegram bot with inline keyboards, callback handlers, conversational state, multi-step forms, moderation/admin flows, or persistent edits.

## Requirements capture before implementation

Before coding a multi-channel moderation bot, confirm the deployment boundary explicitly: whether isolation is per pair, per target channel, or shared. If separate bots are chosen, model one bot as one target channel with a configurable list of donor channels and a shared prompt; keep tokens, `.env`, SQLite database, logs, and processes isolated per bot. Record unresolved choices such as provider/model names, image replacement semantics, album handling, edit handling, draft durability, and deletion tracking before implementation. Do not start implementation when the user has explicitly asked for review-only or is still supplying requirements.

For Telegram channel ingestion, use `channel_post` for new posts and `edited_channel_post` for edits. `chat_member` is not a post-ingestion update. Treat donor deletion tracking as a separate user-client integration rather than assuming Bot API coverage.

## Minimal independent bots

For small bots with a single command and no shared state, keep the deployment deliberately small: use one project directory, an `.env` file with one named token per bot, one immutable configuration record per bot (token environment variable, `/start` text, and media path), and one process that starts an independent `Application` and polling updater for each configuration. This preserves separate Telegram identities without duplicating source trees.

Never ask a user to paste production bot tokens into chat when they can enter them locally. Create a blank `.env` template with explicit variable names, keep it out of version control, and have the user confirm once populated. At startup, fail clearly for a missing token or media file; then verify each identity with a successful `getMe` request and a running polling updater before calling the bots live. A manual `/start` check remains the final delivery verification.

For a photo-only welcome flow, reply to `/start` with `reply_photo` and set the intended phrase as the caption. This is a single Telegram message with the photo and text, rather than a separate text message followed by media.

## Design the interaction as a state machine

1. Identify the entry callback and the message type that completes each state.
2. Store the minimum state in `context.user_data`, including the target record ID and current step. Clear stale state when entering a new flow and on completion/cancellation.
3. Use stable, bounded callback-data formats. Validate the record, step, permissions, and ownership at every callback boundary; never trust IDs or roles merely because they came from a button.
4. Keep navigation separate from mutation: `next`/`back` displays the current record, while an explicit `edit-field` callback requests input and the next text message performs one validated update.
5. After a mutation, reload the record from the database before rendering the next screen. This ensures normalization and audit behavior are visible to the user.

## When to Use

Use this skill for new Telegram bot flows that combine inline callbacks, one or more text-message states, and a mutation such as editing a catalog record or reviewing a draft.

## Multi-field editor pattern

For a sequential editor, define one ordered field specification containing the storage key, Russian label, and input prompt. Render the step number, total, current value, explicit `Изменить`, `Назад`, `Далее`, `Готово`, and `Отмена` actions as applicable.

Parse scalar values with trimming and reject empty required values. Parse tag-list values from comma-separated text, with a documented marker such as `нет` to clear optional lists. Send all values through the existing model/database normalization rather than duplicating canonicalization in the handler. Record each manual change in the existing audit log with a field-specific reason.

Avoid a single free-text edit handler for a record with multiple editable fields: it is ambiguous, easy to overwrite the wrong property, and makes later validation difficult.

## Bug-report triage: callback UI vs Web App

Before editing, identify the delivery surface from the user’s wording and reproduce the named control in the matching codebase. In <PROJECT>, a Telegram inline button has `callback_data` and is handled in `app/bot.py`; the separate Web App lives under `web-catalog/`. Do not infer that similarly named controls are the same feature.

For a report that a callback unexpectedly navigates away, trace the callback from the keyboard factory to its branch in `callbacks()`. Check whether the handler invokes a navigation renderer such as `show_catalog()` after changing state. The desired non-navigation behavior should instead re-render the current screen with the updated state (for example, clear `context.user_data["filters"]` and use `_replace_with_text(..., filters_keyboard(...))`).

Add a focused regression test for the observable keyboard/result state before the production edit, then run it before the full suite.

## TDD workflow

Follow the loaded TDD skill, using vertical slices:

1. Add a focused keyboard/state parsing test before production code.
2. Run it and confirm the expected missing-symbol or behavior failure.
3. Implement the smallest keyboard/helper slice.
4. Run the focused test to green.
5. Add the next behavior test for parsing, persistence, permission rejection, or cancellation.
6. Run the complete suite before declaring completion.

Test observable behavior: labels, callback data, parsed values, persisted fields, and audit records. Avoid tests that only assert private implementation details.

## Verification and operational release

For a bot-only change:

1. Run focused tests, syntax compilation, and the complete suite from the project root.
2. If persistent data is touched, test normalization and audit behavior with a temporary database.
3. On Windows, inspect the native process tree using `wmic process where "CommandLine like '%start_three_bots.py%'" ...`. Stop only the identified supervisor tree; do not broad-kill `python.exe`.
4. Restart exactly one supervisor and confirm its output names every expected child module. Check for duplicate supervisor trees, which can cause polling conflicts and stale code.
5. Record the feature, tests, restart result, and the next manual Telegram verification in the durable project note.

## User-facing availability messaging

When the owner defines guaranteed operating hours, state the timezone and whether the schedule is daily. Put the identical, concise availability notice in both `start`/welcome copy and the main-menu renderer, so it reaches new and returning users without a separate command. Add a focused regression test that asserts the hours and timezone in both surfaces. This is informational copy only: do not block commands outside the stated window unless the owner explicitly asks for enforcement.

## Owner Receipt-Bot Workflow

When a Telegram/WebApp product uses a server-confirmed payment provider such as YooKassa, keep customer delivery and owner receipt handling separate. The provider webhook verifies the payment and identifies the order's authenticated Telegram account; notify a dedicated, owner-only receipt bot rather than the customer-facing bot. Display the customer name and `@username` only as context: use the stored Telegram ID as the delivery identity because usernames are optional and mutable.

A receipt flow should be explicit: the owner taps `Отправить чек`, the receipt bot records the pending order in owner-scoped state, the owner sends a PDF/photo/document or receipt link, and the customer-facing bot delivers that content to the stored customer chat. Reject any callback or upload from a non-owner, validate that the order is paid and still awaiting a receipt, and persist receipt-delivery status so duplicate webhooks or retries never request or send a receipt twice.

Do not infer a Telegram user from a manual bank transfer: without an order created by an authenticated Web App/bot flow, a payment provider does not provide a reliable Telegram recipient. Never ask the owner to disclose bot tokens in chat; require an explicitly named local `.env` variable and validate it at supervisor startup.

## Operational failure alerts

For background work that can fail after the user-visible mutation has already succeeded, add an owner-facing technical alert at the failure boundary. Generate a fresh opaque operation ID at the start of each attempt and include only the operation kind, operation ID, and exception class in the Telegram alert. Do not include exception text, provider responses, API keys, user prompts, filesystem paths, or uploaded media. Alert delivery must be best-effort: log its own failure and never replace the original error or break the user workflow. Cover each independently catchable AI/provider and deployment/publishing path, including background tasks.

When restarting a Windows multi-bot supervisor after bot-code changes, first enumerate native processes by the full supervisor command line. Require exactly one supervisor tree before starting a replacement; identify duplicate trees explicitly and stop only those identified supervisor PIDs with their child trees. Do not broad-kill `python.exe`, and do not start another supervisor while an existing tree may still be alive. Verify after restart that every expected child module is present and that no duplicate supervisor remains.

## Test registration and handler coverage

When testing Telegram application wiring, assert registered handler types and their intended callback/update filters, rather than only a raw handler count. A count can hide a missing required handler or fail merely because an independently required command handler was registered. Define the expected public registration surface in the test before implementation; do not weaken or alter it after adding production code solely to match an accidental implementation.

## Owner-only role administration

For owner role-management features, treat the command menu, command handlers, data access, and user-facing help text as one public surface. Add owner-scoped commands through the existing `set_my_commands` path and register each `CommandHandler`; do not expose them to ordinary users.

A current-role report should cover every *known* account, not just role rows: merge assigned-role records, the bot's first-start/user identity records, and any persisted request/submission tables that contain Telegram identity data. Default users without an explicit row to the ordinary-user role. Prefer identity data from the canonical user record; otherwise use the latest non-empty username/display name from a request record. Group the result by role and show a stable identity fallback: display name and `@username` when available, otherwise the Telegram ID.

Implement role removal as an explicit command that assigns the ordinary-user role through the existing authorization/storage path, then synchronizes any dependent remote account role. Protect the configured owner in the data-access layer as well as the handler, so an alternate command cannot demote the owner. Add focused tests for all of: command-menu exposure, merged current-role listing, removal target role, non-owner rejection, and owner protection.

## Multi-message conversational modes (pop vs get)

For a flow where the user may send SEVERAL messages in a row that each create a separate record (e.g. support requests), do NOT `context.user_data.pop("state_key")` in the receiving handler — popping ends the mode after the first message, so subsequent messages are silently dropped or routed elsewhere, and each one cannot be taken into work separately. Use `get()` and keep the mode active; end it only at explicit exits (menu button / cancel callback — clear the key there). Applies to both text and photo variants of the same flow. Symptom of the bug: "second message can't be claimed/processed".

## Markdown injection: escape external strings in parse_mode messages

Any externally supplied string — user display names, `@username`s, user-written texts, DB fields editable by masters/admins (titles, descriptions, AI values), error strings — must be escaped before insertion into a message sent with `parse_mode=ParseMode.MARKDOWN` (or legacy MARKDOWN_V1), or a nickname like `_*вася*_ [тест]` breaks or hijacks formatting (vulnerability class: Markdown/HTML injection).

Standard helper (<PROJECT> `app/bot.py`, added 2026-08-26):

```python
_MD_SPECIALS = re.compile(r"([_*\[\]`])")

def md_escape(value) -> str:
    """Escape Markdown special characters in externally supplied text."""
    return _MD_SPECIALS.sub(r"\\\1", str(value))
```

Apply it at the RENDERING site, not at write time (DB stays raw): inside format helpers (`format_design`, editor previews, notification builders) and inline f-string captions sent with MARKDOWN. Do NOT escape keyboard button labels or `callback_data`. Messages sent without `parse_mode` are plain text and need no escaping — check each call site before blanket-editing.

Test pattern: feed a nickname containing every special (`_*x*_ [y] \`z\``) through the helper and assert each char appears preceded by a backslash, and that template markup around it survives; plus plain-string and non-string-input cases.

## Pitfalls

- Do not leave an old state key active when starting a new editor; stale state can route a later text message into the wrong flow.
- Conversely, do not `pop` a mode key in handlers for flows meant to accept repeated consecutive messages; only explicit exit actions should clear it (<PROJECT> 2026-08: second support message was unclaimable because `receive_support_message` popped `support_active`).
- Do not place a generic `card:edit:` branch before more specific prefixes such as `card:editfield:` when matching uses `startswith`; route specific callbacks first.
- Do not assume callback acknowledgement proves the mutation succeeded; reload and render the saved record.
- Unescaped user/DB strings in `parse_mode=MARKDOWN` messages are a Markdown-injection vector; route them through `md_escape()` at render time (see section above).
- Do not claim Telegram UX is live from unit tests alone; complete one manual test in Telegram after restart.
- A bot restart is required for `app/bot.py` changes, but not for static website-only changes.

## Reference

See `references/multistep-editor-pattern.md` for the implementation recipe and regression checklist.

## Completion checklist

- [ ] Entry, input, navigation, completion, and cancellation states are explicit.
- [ ] Callback boundaries validate permissions and record existence.
- [ ] Scalars, lists, and empty markers are tested.
- [ ] Database normalization and audit are reused.
- [ ] Focused test failed before implementation.
- [ ] Full suite and syntax checks pass.
- [ ] Supervisor restart and child modules are verified when bot code changed.
- [ ] Durable project note is updated.
- [ ] Manual Telegram verification is completed or clearly listed as pending.
