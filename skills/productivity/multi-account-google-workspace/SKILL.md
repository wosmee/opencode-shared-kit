---
name: multi-account-google-workspace
description: "Use when editing Google assets for a specific account."
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [windows, linux, macos]
metadata:
  hermes:
    tags: [google, sheets, drive, oauth, multi-account, verification]
---

# Multi-account Google Workspace

## When to Use

Use when the user requests a Google Sheet, Doc, Drive asset, or other Workspace change under a named Google account and multiple local OAuth accounts may exist.

## Purpose

Create or update Google Sheets, Docs, Drive files, and related Workspace assets in the *specific Google account* named by the user, without accidentally acting through a different locally authorized account.

Use alongside the standard Google Workspace skill for API commands and OAuth setup.

## Workflow

1. **Treat the requested account as a hard scope.** Read the current account-to-token mapping from the maintained local account note or credential registry. Do not infer account identity from the active token filename.
2. **Verify identity before the write.** Activate only the selected account credential temporarily, then call Gmail `users.getProfile` (or an equivalent authenticated profile endpoint) and inspect the returned `emailAddress`; do not treat the token filename, OAuth client, or an empty local `Credentials.account` field as identity proof. Continue only if the returned address exactly matches the requested address. If the wrapper lacks a profile command, use the underlying Google API client directly and record the returned address privately for verification.
3. **Protect the previously active credential.** Back it up, restore it with an unconditional cleanup handler, and verify that restoration runs on both success and failure. Never leave a different account active after the operation.
4. **Discover the complete source list before authoring.** If the file must represent existing Telegram topics, projects, categories, or other local entities, query the authoritative live registry/history first. Do not rely only on remembered names or a partial contextual list.
5. **Apply the requested change only after consent.** A direct instruction to create or edit the asset is sufficient consent. For other edits, follow the standard confirmation rules of the Workspace skill.
6. **Design Sheets for immediate daily use.** For note capture, use a primary log with a short fixed schema, frozen header, filters, wrapped text, sensible widths, and data-validation lists. A separate directory/reference tab should explain categories and intended usage.
7. **Verify through the API.** Read back the relevant ranges, confirm exact headers and every requested category/topic, and report the resulting URL. If any category was added after an omission, update both the table rows and the validation options. For financial trackers, also read back the computed summary values and check them independently against the transaction rows; a sheet can exist and contain rows while formulas still show parse errors.

## Financial tracker pattern

Use a month-aware operations log with columns such as Month, Date, Type, Category, Description, Amount, Payment method, and Comment. Record refundable deposits separately from income, with a distinct type/category, so the summary excludes them. If the user's category subtotals do not equal the stated total, ask how to allocate the difference before writing it; an explicit "other expenses" allocation is acceptable. After structural changes such as inserting a Month column, update every formula's shifted column references and verify both aggregate totals and per-category totals. When writing formulas through the Sheets API, `userEnteredValue.formulaValue` must include the leading `=`; otherwise formulas may be stored but evaluate as parse errors. Keep formulas in the spreadsheet language/API syntax that the target sheet accepts and inspect `effectiveValue.errorValue` during verification.

## Sheets pattern: topic ideas and notes

Recommended primary-log columns:

| Topic | Idea / note | Type | Status | Priority | Next step | Date | Link / context |
|---|---|---|---|---|---|---|---|

Recommended dropdown values:

- **Type:** Idea, Note, Task, Observation, Question
- **Status:** New, In progress, Deferred, Done
- **Priority:** High, Medium, Low

Seed one blank capture row per confirmed topic only when it makes first use clearer. Keep the topic directory on a separate tab and preserve user-entered content when correcting or extending the setup.

## Large local-tree uploads to Drive

For a confirmed upload of a large local directory, first inventory the complete source tree (file count and total bytes) and check destination quota. Create a single root folder, preserve each file's relative subdirectory, and use resumable uploads with durable progress keyed by relative path and size. Make retries idempotent: skip recorded files whose size is unchanged and check Drive for an existing same-name/same-size file before uploading. Run in the background only after exact account verification and consent. On completion, read the progress record and verify the uploaded count against the source inventory. Drive `q` filters require single-quoted string literals; do not insert JSON-quoted filenames, particularly for non-ASCII names. Escape backslashes and apostrophes in literal values.

## Pitfalls

- Do not silently use whichever OAuth token is currently active.
- Do not create a topic/category list from memory when an authoritative live routing or project registry is available.
- Do not overwrite an entire populated sheet merely to add omitted categories; append or make targeted edits.
- Do not call the work complete after creation alone: verify both structure and the final topic/category count.
- Never expose OAuth tokens, client secrets, or raw credential contents in messages or skill files.
