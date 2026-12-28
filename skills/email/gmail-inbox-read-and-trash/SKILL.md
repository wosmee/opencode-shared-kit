---
name: gmail-inbox-read-and-trash
description: Read every Gmail inbox message, then trash and verify it.
version: 0.1.0
author: <USER>, Hermes Agent
license: MIT
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [Gmail, cleanup, inbox, Google Workspace]
    related_skills: [google-workspace]
---

# Gmail Inbox Read-and-Trash

Use for an explicitly authorized full cleanup of a Gmail inbox. It reads each message before moving the original inbox set to Trash; it never empties Trash.

## When to Use

- The user explicitly authorizes reading and deleting all Inbox messages.
- Use the Google Workspace OAuth account after confirming it is authenticated.
- Do not use for permanent deletion or if the user has not clearly approved removal.

## Procedure

1. Load `google-workspace`, then use `terminal` to run `setup.py --check` with the native Windows-safe path `E:/hermes/...` when on this host. Stop if authentication fails.
2. Use the Gmail API client directly in one Python script, not `gmail search --max 500`: the wrapper's `--max` does not paginate and emits a large, slow per-message metadata listing.
3. Call `users().messages().list(userId='me', q='in:inbox', maxResults=500, pageToken=...)` until `nextPageToken` is absent. Retain this original ID list so new incoming mail is not unintentionally moved.
4. Read every ID with `users().messages().get(..., format='full')`. Use a background `terminal` process for a large mailbox because full reads may exceed the 600-second foreground limit.
5. Move the saved IDs to Trash using `users().messages().batchModify` in chunks of at most 1,000 IDs: add `TRASH`, remove `INBOX`.
6. Verify `q='in:inbox'` returns zero messages. Optionally verify every saved ID has `TRASH`. Report count read, count moved, Inbox count after check; do not expose message bodies or sensitive codes in the summary.

## Pitfalls

- Gmail's `maxResults` maximum is 500 per page; a single wrapper search is not exhaustive.
- `batchModify` moves to Trash reversibly. Do not call the permanent-delete endpoint and do not empty Trash.
- The Hermes terminal appends a working-directory marker to captured output, so parsing a terminal JSON capture directly can fail. Prefer in-process API handling.
- `HERMES_HOME` may be formatted as a Windows path that bash cannot pass to native Python. On this Windows host use `E:/hermes/skills/productivity/google-workspace/scripts/...`.

## Verification

The cleanup is complete only when the post-operation Gmail query `in:inbox` returns an estimate of zero. State that Trash was left untouched.
