---
name: dependency-and-environment-audit
description: "Use when auditing dependencies or env vars before cleanup."
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [windows, linux, macos]
metadata:
  hermes:
    tags: [dependencies, environment variables, dead code, deployment, audit, cleanup]
    related_skills: [codebase-inspection, systematic-debugging]
---

# Dependency and Environment Audit

Use this skill when reviewing a repository for potentially unused dependencies, undocumented environment variables, or dead configuration before deleting anything. The goal is an evidence-backed candidate list, not speculative cleanup.

## Workflow
1. Confirm the exact repository path and work read-only unless deletion is authorized. Preserve pre-existing working-tree changes.
2. Inspect all dependency manifests and deployment definitions: Python and JS manifests/lockfiles, Docker/Compose, Render, Wrangler, CI, Procfiles, Makefiles, and startup scripts.
3. Search source, tests, scripts, and config while excluding `.git`, virtualenvs, `node_modules`, build output, caches, and generated Wrangler artifacts.
4. Search with import aliases, not only distribution names. Common Python examples: `Pillow` → `PIL`, `python-dotenv` → `dotenv`, `python-telegram-bot` → `telegram`. Also inspect dynamic imports and framework integration.
5. Collect environment names from `.env*`, deployment/CI/Docker/Wrangler config, and access patterns such as `os.getenv`, `os.environ`, `process.env`, and `import.meta.env`. Classify each as code-referenced, deployment-declared, documented/example, local-only, or unknown.
6. For every candidate, provide exact file paths and representative symbols/lines where practical. Use confidence labels: Used, Potentially unused, Undocumented/local-only, or Unresolved.
7. Validate before deletion: run import/compile checks, tests, relevant scripts, and deployment entrypoint checks. For a dependency, test removal only in an isolated copy/branch; for an env var, check secret stores, CI, scheduled jobs, and runbooks.
8. Keep audit-only work read-only. Report files modified, normally none.

## Evidence rules

- Never call a package unused because its PyPI/npm name has no literal source hit.
- A utility-script-only dependency is still used.
- Absence from `.env.example` does not prove an env var is dead; it may serve an importer, admin tool, CI job, scheduled task, or optional feature.
- Compare deployment declarations with the actual start command; a manifest can contain stale or future configuration.
- Do not reproduce secrets. Report only names and that credential-shaped values were present.

## Output

Return a structured report with scope, manifests inspected, dependency evidence, env references, candidate removals grouped by confidence, false-positive caveats, validation required, security observations, and modified files.

## Reference

See `references/<PROJECT>-audit-2026-08.md` for a condensed Python + Cloudflare/Render audit example and alias-aware findings.