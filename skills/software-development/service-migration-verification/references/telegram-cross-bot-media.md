# Telegram cross-bot media and single-instance review

## Durable media handoff

A Telegram `file_id` obtained by bot A may be rejected when bot B tries to send it. For workflows where a collector bot hands media to a moderator bot:

1. Download the media with the collecting bot immediately after receipt.
2. Store it under a controlled local/object-storage path.
3. Persist that path in the shared request record alongside the original `file_id` for traceability.
4. Have the reviewer send the persisted file, not the foreign bot's ID.
5. For legacy records, catch invalid-file errors and still send the request metadata plus moderation controls; one bad record must not abort the pending queue.
6. Add a schema/path regression test and exercise upload → review after restart.

## Windows polling verification

Before restart, enumerate the full process tree and identify every launcher, not only child interpreters. Stop duplicate supervisors and their descendants. Start one authoritative supervisor, then verify exactly one process per logical bot and inspect fresh logs for absence of `Conflict: terminated by other getUpdates request`.

Do not assume a successful background-launch command means the old tree was stopped; Bash/uv wrappers, Startup, Task Scheduler, or another supervisor may recreate it. Use the owning launcher or `taskkill /T`, then re-enumerate command lines and parent relationships.
