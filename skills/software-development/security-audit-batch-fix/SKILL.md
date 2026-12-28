---
name: security-audit-batch-fix
description: Use when fixing all vulns from an audit note via subagents.
version: 0.1.0
author: Hermes Agent
license: MIT
platforms: [windows]
metadata:
  hermes:
    tags: [security, delegation, deploy]
    related_skills: [<PROJECT>-website-feature-release, <PROJECT>-supervisor-recovery, nails-test-environment]
---

# Batch Security Fixes from Audit Note (<PROJECT> pattern)

## When to Use
User says "исправь все уязвимости из заметки X" / fix-all-vulns task with ready-made per-fix prompts in an Obsidian note.

## Workflow
1. Read the note first; it usually contains per-fix prompts, test-run commands, and deploy order — trust them over assumptions.
2. Partition fixes by FILE, not by number: all fixes to one hot file (e.g. cloudflare-worker/src/index.js) go to ONE subagent sequentially; fixes in other files (bot.py, frontend js) run as parallel siblings.
3. Subagent budget pitfall: a leaf agent that reads several large files + all tests exhausts its iteration budget before editing. First worker attempt died reading 7 files. Mitigate by instructing: "read the target file ONCE, patch it immediately, read tests selectively via grep, full test run at end only".
4. Always verify subagent claims yourself before reporting: re-run the full suites personally (`npm test`, `env -u PYTHONPATH ./.venv/Scripts/python.exe -E -m pytest tests -q`) and grep for key markers (removed symbol absent, new helper present).
5. Schema traps live in migrations: CHECK constraints on status columns silently reject new values like 'expired' — a plain ALTER ADD COLUMN is not enough, table rebuild required. Check migrations/ before assuming ALTER works.

## Deploy checklist (worker stack, <PROJECT>)
Order: d1 migrations apply --remote → wrangler deploy (API) → build_catalog.py + wrangler-site.toml → pages deploy dist --project-name=<PROJECT> --branch=main → restart four bots.
Live verify without dig/nslookup on this host: get IPs via `curl -s "https://dns.google/resolve?name=...&type=A"`, then `curl --resolve domain:443:IP`. Probes: unauthenticated POST to guarded endpoints must give 401 (not 500/200).

## Pitfalls
- git-bash has no `dig`; dns.google JSON + grep works.
- taskkill /T output is garbled OEM — judge success by a fresh psutil scan, not the messages.
- After bot restart wait ≥75 s and check one ≥60 MB worker process per module; wrapper children ~4 MB are normal.
- Skill descriptions must be ≤60 chars or create is rejected; put detail in body.
