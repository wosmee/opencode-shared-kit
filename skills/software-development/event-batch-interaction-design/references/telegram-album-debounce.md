# Telegram albums: debounce acknowledgement

## Observed delivery model

Telegram supplies album photos as separate message updates that share `media_group_id`. A handler therefore receives one event per photo even though the user sent one album.

## Verified handling

- Store every photo in the current moodboard/reference list immediately.
- Key the pending acknowledgement as `<effective_user.id>:<media_group_id>`.
- On every subsequent album item, cancel the earlier `asyncio` task and register a replacement.
- After a short debounce delay, the remaining task sends one message with the aggregate number of saved references and the next-step keyboard.

## Regression coverage

The regression test used four messages with `media_group_id = "album-1"`, waited slightly longer than the debounce interval, and verified exactly one reply containing the final `4/6` count. The full test suite then passed.
