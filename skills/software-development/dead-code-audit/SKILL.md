---
name: dead-code-audit
description: "Use when auditing repos for unused code and duplicate logic."
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [windows, linux, macos]
metadata:
  hermes:
    tags: [dead-code, unused-files, dependencies, environment-variables, duplication, refactoring, evidence]
    related_skills: [simplify-code, requesting-code-review, test-driven-development]
---

# Evidence-First Dead-Code Audit and Safe Deduplication

Use this skill when a user asks to find or remove unused files, components,
imports, dependencies, environment variables, commented-out code, generated
artifacts, or duplicated logic. The defining rule is **audit first, edit only
after explicit approval**.

## Operating contract

- Identify all relevant repositories before scanning.
- Record branch, remote, and dirty state. Preserve unrelated working-tree
  changes; never claim they belong to this task.
- Produce an evidence-backed candidate list before deletion.
- A missing static reference means “no discovered reference,” not proof of
  non-use. Consider dynamic imports, reflection, string registries, direct
  URLs, CLI/manual entrypoints, cron, CI, deployment configuration, rollback
  snapshots, and operator documentation.
- Ask for approval of exact files/groups and imports before deleting.
- Do not commit, deploy, or remove unrelated changes unless explicitly asked.

## Audit workflow

### 1. Inventory and scope

For each repository collect:

```text
root, Git branch, remote, dirty/untracked status, source roots,
package/dependency manifests, deployment configs, test commands, entrypoints
```

Exclude dependency/build/cache directories from broad scans, but inventory them
separately so generated artifacts are not silently missed.

### 2. Use several independent detectors

Combine:

- repository-wide literal and word-boundary search;
- AST import/binding/use analysis for Python or equivalent JS/TS analysis;
- export and HTML script-reference analysis;
- package-manifest versus source import comparison;
- environment-variable references across source, tests, configs, CI, and docs;
- generated-file and build-output inspection;
- test and entrypoint discovery;
- `git log`/`git blame` when purpose is unclear.

Static tools produce candidates. They do not authorize deletion.

### 3. Evidence table

Every item must include:

```text
path:line(s) | category | candidate | evidence of no use |
known consumers/entrypoints checked | confidence | false-positive risk |
risk tier | proposed action
```

Confidence:

- **high** — no references across source/config/docs/tests, not an entrypoint,
  and history/deployment checks show no active purpose;
- **medium** — no discovered references but manual use, direct URL use,
  rollback, or dynamic loading remains plausible;
- **low** — incomplete visibility or a public/runtime contract may be involved.

Do not call something “proven dead” if only grep was performed.

### 4. Category-specific checks

**Files/components:** check imports, package exports, route registries,
HTML/script tags, dynamic loaders, CLI entrypoints, scheduler/supervisor lists,
docs, and deployment manifests.

**Imports:** distinguish genuinely unused imports from imports with side effects,
package initialization, type-only behavior, `__future__` imports, wildcard
exports, and dynamically inspected names.

**Dependencies:** search imports and executable/config references, including
optional extras and transitive runtime requirements. Do not remove a package
merely because current source does not import it; check deployment/build
scripts and historical/runtime entrypoints.

**Environment variables:** search exact names across source, tests, manifests,
CI, deployment platforms, and docs. An `.env.example` entry referenced only in
documentation may be intentionally reserved; classify it instead of deleting
it automatically.

**Commented blocks:** identify code-like comments, then check whether they are
examples, migration notes, operational instructions, disabled feature flags,
or historical context. Remove only clearly obsolete commented-out code after
approval.

**Generated artifacts:** check active build output, config directories, ignore
rules, release process, and rollback/debug purpose. Alternate builds and
 dry-run bundles are not automatically dead.

### 5. Approval gate

Present the report and stop. Ask the user to approve exact groups. If they
approve only some items, apply only those items. Keep uncertain candidates in
a separate “needs confirmation” section.

## Safe duplicate consolidation

After deletion approval, analyze duplicate logic separately. For each proposed
helper compare:

- inputs and defaults;
- return values and serialization;
- exceptions and error messages;
- ordering, retries, timeouts, and concurrency;
- side effects, resource ownership, and cleanup;
- environment/config lookup context;
- public exports, route names, and CLI behavior.

Extract only when the shared contract is truly identical. Preserve wrappers or
separate helpers when differences are intentional. Do not rename public
symbols, API routes, database columns, config keys, or deployment paths in a
cleanup pass.

Use characterization tests before or alongside the refactor. Run focused tests
for each touched area, then the project suite and static checks. Compare
before/after outputs and errors where practical. If identical behavior cannot
be demonstrated, report the refactor as a proposal rather than applying it.

## <PROJECT>-specific guardrails

For `<PROJECT_DIR>`:

- inspect `tools/start_four_bots.py`, Render, Wrangler, HTML entrypoints,
  build scripts, and `docs/` before classifying files;
- distinguish manually runnable import/report scripts from unused modules;
- treat `web-catalog/dist*` and Wrangler dry-run outputs as generated or
  rollback candidates until deployment history is checked;
- do not confuse active `web-catalog/dist/` with alternate snapshots;
- run tests with the project’s isolated Python environment and cleared
  `PYTHONPATH` as documented by the project skill.

## Pitfalls

- Never delete before showing evidence and receiving approval.
- Never equate “not imported” with “not used”; CLI and direct URL entrypoints
  are common exceptions.
- Do not trust one detector or one clean tool report.
- Do not fold near-duplicate logic together merely because names and bodies
  look similar; runtime context can be part of the contract.
- Do not include pre-existing dirty changes in the task diff.
- Do not claim tests or behavior preservation without actually running them.
- Do not turn a failed or unverified experiment into a recommended workflow.

## Reference

See `references/dead-code-audit-evidence.md` for the reusable evidence-table
format, search checklist, and examples of common false positives.
