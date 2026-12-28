---
name: security-hardening-delegation
description: Use when fixing batches of vulnerabilities via subagents.
version: 1.0.0
---

# Security Hardening Batches via Delegation

## Workflow
1. Collect findings into a single source note (for <PROJECT>: Obsidian «фикс ногтей» — contains ready-made per-finding fix prompts).
2. Group fixes by file/module. Fixes to the SAME file must go to ONE subagent (sequential), independent modules (e.g. Python bot vs JS storefront vs worker) can run as parallel leaf agents.
3. Dispatch with: project context (existing helpers, test conventions, deploy constraints), explicit "do NOT deploy" boundary, and a required report format.
4. Verify independently before trusting reports (see below).

## Subagent iteration budget (critical pitfall)
- Leaf subagents exhaust their iteration budget by reading files. A 12-fix task over a 763-line file died at max_iterations having changed nothing — yet reported status=completed.
- Mitigation, put IN THE DISPATCH CONTEXT:
  - "Read the target file ONCE; apply patches without re-reading."
  - "Run only targeted tests mid-task; one full suite at the end."
  - List existing helper functions by name so the agent doesn't rediscover them.
- ALWAYS verify actual changes after delegation: `git status --short`, grep for expected markers (new constants/migrations/tests). A completion report is self-reporting, not proof.

## Verification gate before deploy
- Run every suite yourself: vitest (`npm test` in worker dir) + pytest full run. Do not rely on each agent's own green claim when they touched shared files or tests.

## Deploy coupling
- Code-only fixes are invisible to the user until deployed. For Cloudflare Workers sites this is typically multi-layer (worker deploy + site build + pages deploy). Confirm deploy plan with the user — never deploy autonomously from a fix batch.

## <PROJECT> conventions (project-specific)
- Worker rate limits: `enforceRateLimit(db, scope, subject, limit, windowSeconds)` + `rateLimitSubjects(request, user)`; unified 429 text «Слишком много попыток. Попробуйте позже.»; refund endpoint authorized by bot HMAC only.
- Test mocks: db.batch → [{meta:{changes:N}}], .first() → {count:N}. Python tests need `env -u PYTHONPATH ./.venv/Scripts/python.exe -E -m pytest tests -q` (see nails-test-environment skill).
- Migrations numbered sequentially; check real schema before ALTER TABLE assumptions.
- Markdown injection fix pattern: `md_escape` helper escaping `_ * [ ] \`` applied where external names enter ParseMode.MARKDOWN messages; keyboards/callback_data untouched.
