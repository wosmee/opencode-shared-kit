---
name: financial-spreadsheet-maintenance
description: "Use for finance spreadsheet updates."
version: 1.0.0
author: Hermes
license: MIT
platforms: [windows, macos, linux]
metadata:
  hermes:
    tags: [finance, spreadsheets, Google Sheets, budgeting, reconciliation]
---

# Financial spreadsheet maintenance

## When to Use

Use this skill for personal finance spreadsheet redesigns, data corrections, recurring balance updates, and reconciliation of user-provided income, expenses, deposits, and account balances.

Use this skill when improving, cleaning, importing, or updating a personal finance spreadsheet, especially when the user gives authoritative totals or an existing balance.

## Core rule: model the user's accounting, not an inferred one

Before changing formulas or categories, extract the user's stated facts and treat them as authoritative. Distinguish period expenses, period income, refundable deposits, period net, and current account balance. The current account balance may include activity before the tracking period; it is not automatically the period net. Store it as a separate explicit field and update it on every subsequent financial update.

Never derive the current account balance from a newly started tracking period unless the user explicitly says the account was empty or tracking began at account creation.

## Workflow

1. Verify authentication and locate the exact workbook/account.
2. Read sheet names, values, formulas, and existing categories before editing.
3. Build a small ledger from the user's message and reconcile category totals against stated totals using code/calculation.
4. If stated totals and line items differ, do not silently invent a category or alter a line. Flag the discrepancy or record only an explicitly supplied adjustment.
5. Keep refundable deposits in their own transaction type and summary block; do not count them as income.
6. Split compound real-world events into clear rows when necessary, such as a refundable deposit and the amount actually kept.
7. Preserve the user's wording and categories; do not force a generic taxonomy because a category is missing.
8. Improve presentation with numeric values, currency formatting, filters, frozen headers, sensible widths, and dropdowns that match the user's vocabulary.
9. Put calculated period metrics and the current account balance in visibly separate blocks.
10. Obtain confirmation before modifying a cloud spreadsheet.
11. Prefer formulas for repeatable summaries, but use a fixed/manual current balance when it represents an external fact.
12. Read back the operation and summary ranges after writing. Verify totals, deposit treatment, current balance, formulas, and the live workbook link. A successful API call alone is not proof of completion.

## Pitfalls

- Confusing period net with current bank/card balance.
- Counting refundable deposits as income.
- Replacing user categories with generic ones.
- Making up a miscellaneous transaction for an unexplained difference.
- Leaving numbers as text merely because they look numeric.
- Claiming the workbook is fixed without reading it back.

## User-specific lesson

For this user's workbook, tracking began after the account had already been in use. The current balance must remain a separate maintained value, not a September-only formula. See `references/september-reconciliation.md` for the validated pattern.
