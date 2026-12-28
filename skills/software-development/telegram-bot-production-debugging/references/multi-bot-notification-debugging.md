# Multi-bot notification debugging reference

## Failure pattern

A main Telegram bot receives user requests. Separate moderator bots poll their own tokens and handle approval/support actions. If a moderator handler calls `context.bot.send_message(user_id, ...)`, the message is sent via the moderator token. A user who never started that bot may produce `Chat not found`. The persisted decision can still be correct, making the bug look like a missing callback.

## Evidence checklist

- Identify which token each process uses.
- Search handlers for `context.bot.send_message` where the recipient is a user ID.
- Confirm the main token is available in the shared environment.
- Search logs for `Chat not found` and `Conflict`.
- Enumerate processes and ensure only one polling instance per token.

## Verification recipe

1. Add a pure token-selection test with a fake environment mapping.
2. Route user notifications through a small helper that constructs a client with the main token.
3. Catch delivery exceptions and report them to the moderator; do not claim successful delivery.
4. Run the project virtualenv test suite and `py_compile`.
5. Stop duplicate supervisors/children, start the canonical supervisor, and inspect fresh logs.

## Important distinction

`Conflict: terminated by other getUpdates request` is a process-topology problem, not evidence that the notification token is wrong. Fix duplicate polling first so subsequent runtime evidence is trustworthy.
