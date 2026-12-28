# Telegram AI operations reference

## Separate credentials

Keep photo analysis and image generation credentials separate:

```env
AI_API_KEY=...              # vision analysis / metadata
IMAGE_AI_API_KEY=...        # image generation key 1
IMAGE_AI_API_KEY_2=...      # image generation key 2
IMAGE_AI_BASE_URL=...
IMAGE_AI_MODEL=...
```

The second generation key must not be placed in `AI_API_KEY_2`; the application reads `IMAGE_AI_API_KEY_2`. Never print, paste, or commit real values. After editing `.env`, restart the bot because environment variables are loaded at startup. Verify only presence/non-emptiness, never the value.

## SQLite WAL verification

Set `PRAGMA busy_timeout = 5000` and `PRAGMA journal_mode = WAL` in the shared connection factory, not only in a one-off migration script. Verify the working database after application initialization:

```python
connection = sqlite3.connect("<PROJECT_DIR>/data/nails.db")
print(connection.execute("PRAGMA journal_mode").fetchone()[0])  # wal
connection.close()
```

On Windows, close verification connections before deleting temporary test directories; WAL keeps extra database files/handles involved. WAL improves reader/writer coexistence but is not a replacement for PostgreSQL or a queue for expensive AI work.

## Telegram polling ownership

Before starting a polling process, ensure no existing process uses the same bot token. Telegram allows only one `getUpdates` consumer per token. If logs show `telegram.error.Conflict`, stop duplicate instances, confirm no Python bot process remains, then start exactly one process from the repository root, preferably:

```bash
./.venv311/Scripts/python.exe -m app.bot
```

Do not report deployment success merely because the command spawned. Poll the process and confirm it remains alive with no `Conflict` or traceback after startup. Keep the process handle/PID for later restart and stop operations.
