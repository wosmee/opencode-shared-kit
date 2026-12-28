# Windows single-instance polling services

## Failure pattern

Telegram long polling returns `Conflict: terminated by other getUpdates request` when two processes use the same bot token. On Windows, duplicate instances may have different interpreter paths (`uv` versus a project `.venv`) and may be descendants of `bash.exe`, so checking only one expected PID is insufficient.

## Evidence-first recovery

1. Enumerate Python command lines and parent PIDs with a process API such as `psutil`.
2. Group processes by logical module (`app.bot`, `app.master_review_bot`, `app.support_review_bot`), not by executable path.
3. Find launcher parents and inspect Startup/Task Scheduler/service registrations before restarting.
4. Stop the complete process tree, including the supervisor, before launching a replacement.
5. Use one supervisor and one autostart registration. Its children should use one project interpreter and write separate logs.
6. After startup, verify exactly one child per logical bot and inspect fresh logs for the absence of Telegram conflicts.

## Important limitation

A supervisor created during an interactive session is not proof of durable ownership: another existing launcher can recreate the old processes and cause a new conflict. Do not report the setup as complete until the old launcher is identified or disabled and the single-instance state remains stable across a verification interval.
