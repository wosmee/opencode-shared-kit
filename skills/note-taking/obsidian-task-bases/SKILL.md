---
name: obsidian-task-bases
description: Use when making an Obsidian task list filterable in Bases.
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [windows, macos, linux]
metadata:
  hermes:
    tags: [Obsidian, Bases, tasks, metadata, migration]
    related_skills: [obsidian]
---

# Obsidian Task Bases

Use this skill when a task list in one Markdown note needs reliable filtering, sorting, grouping, ownership, or status views. Prefer Obsidian's built-in **Bases** core plugin when it is enabled; do not introduce Dataview or another community dependency unless the user explicitly requests it.

## When to Use

Use for a long or growing Markdown task list where the user wants one- or two-click views by priority, status, tag, owner, or date. It is particularly appropriate when a search-based workaround would not be sufficient.

## Outcome

Produce a working task database, not merely a suggested query:

- The dashboard note remains readable and contains an embedded `.base` file.
- Each task has a stable, unique number and its own Markdown note.
- Task metadata is stored as YAML properties, not inferred only from prose.
- The base contains useful named views such as critical, open, in-progress, and all tasks.
- Existing descriptions, tags, completion records, and append-only history are preserved.
- The result is verified by parsing the files and checking counts, numbers, properties, and Base YAML.

## Workflow

1. Read the collaboration rules for the vault before editing. Resolve the concrete vault path and read the full target note, its task-maintenance rules, and the append-only change journal.
2. Check whether `bases` is enabled in `.obsidian/core-plugins.json`. Use the native `.base` format if it is enabled. Confirm syntax from the current official Obsidian Bases documentation when hand-authoring YAML.
3. Record the source file mtime and size immediately after reading. Re-check them before writing; if they changed, abort the prepared migration, reread, and regenerate from the fresh source.
4. Parse the existing task format defensively. Support missing priorities, priorities before or after the task number, and completion annotations after the bold heading. Count task headings and require the expected count before any write.
5. Create a backup of the source note before migration. Never delete the original history. Preserve task numbers permanently; do not renumber or reuse them.
6. Create one note per task in a dedicated folder. Store at least `номер`, `статус`, `приоритет`, `теги`, and `источник` in frontmatter. Store `владелец` and completion date when present. Keep the human-readable title, description, and tags in the note body.
7. Replace the dashboard's duplicated task list with a concise explanation and an embed such as `![[Задачи.base]]`; retain the existing log/history in the dashboard unless the user explicitly asks to move it.
8. Define `.base` views with valid syntax. Scope views to the task folder using `file.inFolder("Задачи")`; filter on note properties such as `статус` and `приоритет`; order by `номер`; expose name, status, priority, owner, and tags.
9. Update the task rules so new tasks use the new folder/properties format. Add a dated, attributed entry to the note's change log and append one entry per changed file to the vault journal. Do not rewrite existing journal rows.
10. Verify on disk: exact task count, numbers form the expected unique set, all required properties exist, enum values are valid, all expected views are present, the dashboard embeds the base, and no old duplicate task headings remain. Spot-check the first, last, completed, and critical tasks.

## Property conventions

Use stable machine-readable values for filters:

- `статус`: `pending`, `in_progress`, `completed`, `cancelled`
- `приоритет`: `Критический`, `Высокий`, `Средний`, `Низкий`
- `теги`: YAML list without `#`; preserve `#tag` in the rendered body when useful
- `номер`: integer
- `источник`: a wikilink or quoted source reference

Keep display labels and prose in Russian when the vault is Russian, but keep status values stable and predictable.

## Pitfalls

- Do not assume every task heading has the same shape. Closed tasks often include a completion annotation after the closing `**`, which must not cause the parser to miss the task.
- Do not use a text search view as the primary database when the user requested structured filtering. Text search cannot reliably distinguish status, priority, owner, and tags.
- Do not treat a successful file write as proof of a complete migration. Verify counts and unique task numbers programmatically.
- Do not replace an append-only journal block with a broad anchored rewrite. A too-wide replacement can accidentally remove neighboring historical rows; restore the rows and add an explicit correction if this happens.
- Do not claim that a Base view works from YAML parsing alone. YAML validity and Obsidian rendering are separate concerns; verify the structure, then open the base in Obsidian when desktop access is available.

## References

For a compact known-good Bases schema and migration-specific lessons, see `references/task-bases-migration.md`.
