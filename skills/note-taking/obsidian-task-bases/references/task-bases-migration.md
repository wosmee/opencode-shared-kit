# Task Bases Reference

## Known-good Base shape

```yaml
views:
  - type: table
    name: "Критичные"
    filters:
      and:
        - 'file.inFolder("Задачи")'
        - 'приоритет == "Критический"'
        - 'статус != "completed"'
        - 'статус != "cancelled"'
    order:
      - номер
      - file.name
      - статус
      - приоритет
      - владелец
      - file.tags
```

Use `file.inFolder()` to prevent unrelated vault notes from appearing. Create separate views for `Открытые`, `В работе`, and `Все задачи`; apply only the additional view-specific filters in each one.

## Migration verification checklist

- The parsed task-heading count equals the number of generated task files.
- `номер` is unique and spans the expected task IDs without gaps or accidental renumbering.
- Every task has `номер`, `статус`, `приоритет`, `теги`, and `источник`.
- Status is one of `pending`, `in_progress`, `completed`, `cancelled`.
- Dashboard embeds the `.base` and no longer duplicates task cards.
- Existing change history remains in the dashboard.
- Backup is retained; journal rows are appended rather than rewritten.

## Robust heading parsing

Legacy task headings can mix forms:

```markdown
**[ ] 14. [Высокий] Summary**
**[x] 16. [Высокий] Summary** — closed (agent, date)
**[ ] 1. Summary**
```

Parse the marker, number, optional priority, and heading separately. Treat text after the closing bold marker as an annotation, not as a reason to discard the heading.
