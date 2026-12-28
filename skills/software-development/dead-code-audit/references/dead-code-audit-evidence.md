# Dead-code audit evidence reference

## Reusable evidence table

| Location | Category | Candidate | Evidence checked | Confidence | False-positive risk | Risk | Action |
|---|---|---|---|---|---|---|---|
| `path:line` | file/import/dependency/env/comment/generated | exact symbol | grep + AST + config/docs + entrypoints | high/medium/low | dynamic use/manual URL/rollback/etc. | SAFE/CAREFUL/RISKY | propose/await approval |

Use exact commands/results or concise output excerpts. Record negative searches
as “no discovered reference in X,” never as universal proof.

## Detector checklist

- `git status --short --branch` and `git remote -v`
- tracked-file inventory excluding caches/dependencies/build output
- literal and word-boundary symbol search
- imports and bindings via AST/static analysis
- HTML script tags, route registries, exports, and dynamic loaders
- package manifests versus imports and build/runtime scripts
- exact environment names across source, tests, CI, deployment, and docs
- CLI modules, supervisors, cron, and manual commands in READMEs
- active build output versus alternate snapshots/dry-run artifacts
- `git log` and `git blame` for uncertain or historical files

## Common false positives

- Python modules without imports that are manual `python -m` entrypoints.
- HTML or JS files opened directly through a deployed URL.
- `.env.example` keys reserved for optional deployments or documented future use.
- imports used for side effects, package initialization, type checking, or
  `from __future__ import annotations`.
- generated directories retained for rollback, incident diagnosis, or release
  comparison.
- exports consumed by dynamic name lookup or external clients.
- similar helpers with different exception, ordering, retry, or resource
  lifecycle contracts.

## Approval and verification

Do not delete candidates until the user approves exact groups. After approval,
make the smallest edit, run focused tests, then the project suite and static
checks. Inspect the final diff and verify the removed symbol/file is absent
from active references. If proof of identical behavior is unavailable, leave
refactoring as a proposal.
