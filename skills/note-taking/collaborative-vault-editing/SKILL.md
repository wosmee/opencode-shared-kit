---
name: collaborative-vault-editing
description: Use when multiple sessions edit a shared notes vault.
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [windows, macos, linux]
metadata:
  hermes:
    tags: [Obsidian, collaboration, concurrency, provenance]
    related_skills: [obsidian]
---

# Collaborative Vault Editing

Use this skill whenever two or more agents, sessions, or people can edit the same notes directory. The goal is to make every change attributable, non-destructive, and immediately discoverable by the next session.

## Operating model

1. Identify the concrete vault path and the shared change journal before editing.
2. Read the collaboration protocol, if one exists, before touching notes.
3. Check the target note's current content, mtime, and byte size.
4. Search the journal and relevant logs for recent edits or an existing solution.
5. Apply the smallest anchored patch that accomplishes the task. Avoid broad formatting cleanup.
6. Immediately reread the changed section and verify mtime, size, and the intended status/content.
7. Append one immutable journal line per changed file, including date, time, agent/session, action, and resulting size. The journal is append-only: never insert a new line at an interior anchor, even if the nearby text looks like the right chronological location. Append at EOF only; if a line was accidentally inserted out of order, leave it immutable and add a later clarification rather than moving or deleting history.
8. Re-read the journal tail and the task/status record before reporting completion. If an external action (such as a migration, deploy, publish, or API update) occurs after the notes were updated, perform a final reconciliation pass: record the newly verified external state in the appropriate current-status section and append journal entries for the notes changed in that pass; never leave an earlier "not done"/"not deployed" claim as the latest status.

## Context handoff and save-state requests

Treat a request to save the current state as a context-handoff operation, not as an automatic Git commit, backup archive, or other side effect. First verify the actual state, then record the verified result, paths/identifiers, preserved rollback points, remaining limitations, next safe step, and how the next session can recheck it. Keep unverified or interrupted actions explicitly marked as incomplete, and never store secrets. Add a new current-state entry or section; do not rewrite an older status entry merely because the state has advanced, since that destroys the historical distinction between a previously verified deploy and later local work. Put reusable procedures and corrections into the governing class-level skill; put task-specific state only in the shared notes and journal.

## Concurrent-edit protection

The initial read is not sufficient protection. A sibling session may write between inspection and patching. Before every write, compare the current mtime and size with the values from the read. If either changed, reread the full target note and reapply the patch against fresh anchors. Never overwrite a note from stale paginated content without first obtaining the complete current version.

When a tool warns that a sibling changed the file, or warns that the source was read with offset/limit pagination, treat that as a hard stop for the current patch. Reread the complete current file first, then reapply the patch against a fresh anchor. Never proceed from a partial read, even when the intended anchor appears near the end. If an edit accidentally lands in the wrong file because an anchor was not unique, correct it transparently with another anchored patch and record the correction in the journal; do not silently rewrite history.

## Task ownership and status

For shared task lists, preserve the existing status vocabulary. A pending task may be claimed by adding the agent and full session identifier plus date and changing it to in-progress. Do not start or change another session's in-progress task without explicit user transfer. Mark a task completed only after rereading the result and confirming the requested behavior or content.

Record the verified result, remaining limitations, and next step in the task log. Keep the task number stable and do not reorder or renumber unrelated tasks.

## Provenance and disputes

Never infer authorship from memory or from the visible style of a note. Use the append-only journal as the primary source, then corroborate with session logs, mtime/size evidence, and live process evidence where relevant. Until checked, use neutral wording such as "the file changed; authorship is being established." Existing journal lines are immutable; corrections are new entries that explicitly identify the mistaken attribution and the evidence.

Use full session identifiers in both note logs and journal lines. A display name alone is ambiguous when parallel sessions share the same agent identity.

## Failure handling

If a write affects the wrong file or duplicates a line, repair only the unintended delta with a precise patch, reread both affected files, and document the correction in the journal. Do not delete unrelated or disputed history. If the target changed repeatedly during the operation, stop attempting broad rewrites and reduce the change to smaller anchored patches.

When editing Windows paths from Python, use raw strings or explicit escaped backslashes; never put a path containing `\\a`, `\\t`, `\\n`, or similar sequences in an ordinary string, because Python will silently turn it into a control character. After any scripted note edit, reread the exact changed line and scan the file for unexpected control characters before appending the journal entry.

Do not treat a successful patch/write return as proof that the intended text survived unchanged: verify the literal identifier, count the replacement, and check for accidental path or encoding mutations before reporting completion.

## Verification standard

A task is complete only when all of the following are true:

- The target note contains the intended change exactly once.
- The task/status record reflects the verified state.
- The append-only journal contains one entry for each changed file.
- The final reread shows no stale or overwritten sibling content.
- Any claimed file size or line count came from an actual tool result.

## Reference

See `references/shared-vault-concurrency.md` for a concise checklist and the journal format used in the validated shared-vault workflow.
