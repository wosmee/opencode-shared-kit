---
name: event-batch-interaction-design
description: "Use when event bursts represent one user-visible action."
version: 1.0.0
---

# Event-Batch Interaction Design

Use when a platform delivers several low-level events for one logical user action—such as messaging albums, file drops, multi-select uploads, or grouped webhooks—and the application should produce one coherent response rather than spam per-item messages.

## Goal

Preserve every input event in application state, while emitting one response at the user-visible batch boundary.

## Workflow

1. **Identify the grouping signal.** Prefer the platform's explicit batch/group identifier. Do not infer grouping from timing alone when an ID exists.
2. **Write a regression test first.** Feed multiple items sharing one group ID and assert:
   - all items were saved/accumulated;
   - exactly one acknowledgement was emitted;
   - the acknowledgement has the final aggregate count.
3. **Keep a pending task per scope.** Key it by both actor and group (for example, `user_id:group_id`) so unrelated users and batches cannot collide.
4. **Debounce only the acknowledgement.** Each arriving item replaces the prior pending confirmation task; it must not remove prior inputs from the accumulated state.
5. **Guard stale tasks.** After the delay, a task may respond only if it is still the task registered under its key. Remove its registration after sending.
6. **Retain immediate single-item behavior.** Inputs without a grouping identifier should take the ordinary, non-delayed path.
7. **Verify cleanup paths.** When a flow is completed, cleared, or cancelled, cancel and remove pending batch tasks so stale acknowledgements cannot appear later.

## Python asyncio Pattern

```python
key = f"{user_id}:{group_id}"
tasks = state.setdefault("batch_tasks", {})
previous = tasks.pop(key, None)
if previous:
    previous.cancel()
tasks[key] = asyncio.create_task(confirm_after_debounce(state, message, key))

async def confirm_after_debounce(state, message, key):
    await asyncio.sleep(DEBOUNCE_SECONDS)
    tasks = state.get("batch_tasks", {})
    if tasks.get(key) is not asyncio.current_task():
        return
    tasks.pop(key, None)
    await message.reply_text(render_aggregate_confirmation(state))
```

## Pitfalls

- **Do not send a per-item reply and then delete/edit it.** The chat has already been spammed and ordering can race.
- **Do not aggregate by a global counter.** Scope state by user/session and batch ID.
- **Do not make generation or expensive processing run per item.** Accumulate inputs first and execute the expensive operation only on the explicit user action that starts it.
- **Do not omit cancellation cleanup.** A pending task can otherwise send an irrelevant message after the user has moved on.

## Verification

Run the new focused test, then the full project test suite. Where possible, also exercise a real platform album or equivalent grouped input after deployment.

See `references/telegram-album-debounce.md` for the concrete Telegram behavior captured in this session.
