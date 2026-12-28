---
name: telegram-chat-export-analysis
description: "Use when inspecting Telegram Desktop chat exports."
version: 1.0.0
---

# Telegram Chat Export Analysis

## When to Use

Use when locating a Telegram Desktop export, verifying its completeness, counting messages, identifying authors, or preparing a private chat export for style or content analysis.

## Workflow

1. Locate the export directory, usually beneath the user's Downloads/Telegram Desktop folder. Do not modify source media or HTML.
2. Identify `messages.html`, `messages2.html`, and further numbered pages. Count message containers structurally across every page; do not estimate from file count, folder size, or page count.
3. Extract the earliest and latest message dates from all pages and report the coverage range.
4. Inventory optional media directories such as `voice_messages`, `stickers`, `photos`, `video_files`, and `files` separately from the message total.
5. To determine whether Telegram is still writing the export, compare a complete snapshot of file paths, sizes, and modification timestamps over a meaningful interval. Check the Telegram Desktop process as supporting evidence only.
6. Distinguish two conclusions in the report:
   - **Write stability:** no files changed during the observation interval.
   - **Historical completeness:** the export covers the requested full date range and its counted messages are plausible for the chat history.
7. Never treat a stable export as proof that it contains the full chat. A completed but date-limited export is still incomplete for full-history analysis.
8. Before author-specific analysis, enumerate sender labels and ask the user to confirm every name/account that belongs to them, including historic display-name changes.

## Preparing Style Analysis

- Text messages establish wording, structure, pacing, and reactions.
- Stickers and GIFs establish recurring expressive choices and timing.
- Voice messages are commonly separate `.ogg` files and generally need transcription before they can inform language style.
- Preserve privacy: avoid repeating intimate chat material unnecessarily, and keep results scoped to the requested purpose.

### Author-Scoped Voice Transcription

When the user asks to analyze only their own voice messages:

1. Parse every `messages*.html` page and inspect each message block containing a `media_voice_message` link.
2. Associate the `voice_messages/*.ogg` path with the sender label and message date from that same block; do not infer authorship from filename, order, or date alone.
3. Normalize confirmed sender aliases before filtering, including variants such as `via @pic` and export-added date/time suffixes. Keep the original label in the audit record.
4. Count and report: all linked voice messages, confirmed user-owned links, excluded links, and unique audio paths. Verify the filtered count is plausible before transcription.
5. Transcribe only the confirmed user-owned paths. Save each result immediately with source path, date, transcription status, duration, and text so an interrupted long run can resume without reprocessing completed audio.
6. Treat automatic transcription as imperfect for isolated words. Extract style observations only from repeated patterns, and keep raw transcripts separate from the compact style profile.
7. Report both completion and coverage: e.g. `209/209 confirmed user files`, technical errors, and total duration. Never report all voice files as the user's without HTML-based author attribution.

For detailed style emulation, distinguish the user's written style from their spoken style. Voice messages often contain longer turns, discourse markers, self-corrections, and reasoning-in-progress that should not be copied mechanically into concise written drafts.

## Reporting Template

Report these verified facts concisely:

- Export path
- Structural message count
- Earliest to latest message date
- Available media categories and counts
- Whether file writes were observed during the stability check
- Whether the export is complete for the user's stated history, with the reason

## Pitfalls

- Telegram's export window may have a date-range selection. Confirm it includes the beginning of the chat through the intended end date.
- A final partial HTML page is normal and does not itself indicate an interrupted export.
- Do not claim full export completion solely because files stopped changing for 15 minutes.
