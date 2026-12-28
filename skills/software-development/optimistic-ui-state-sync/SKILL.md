---
name: optimistic-ui-state-sync
description: Use when async UI toggles can race with server state.
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [windows, linux, macos]
metadata:
  hermes:
    tags: [frontend, async-state, optimistic-ui, race-conditions, webapps]
    related_skills: [systematic-debugging, test-driven-development]
---

## When to Use

Use for favorites, likes, follows, saves, carts, reactions, and other controls that update locally before an asynchronous server mutation completes.

## Core model

Separate:

1. **Intent state** — what the user requested.
2. **Authoritative state** — what the server returned.
3. **Presentation state** — classes, labels, ARIA attributes, badges, animations, and filtered-list membership.

Optimistic UI may update immediately, but completion must reconcile from the server response.

## Procedure

1. Reproduce the exact rapid interaction in the affected list/catalog context. Assert both final data and final DOM state.
2. Trace click handler → local mutation → request → response → rollback → filtering → visual classes. Compare with a working view.
3. Serialize mutations per entity using an in-flight set/map keyed by ID. Ignore or queue repeated mutations for that entity; do not block unrelated entities.
4. Apply optimistic state once, retaining `wasActive` for rollback. Update only the affected presentation unless list membership requires a render.
5. Consume the authoritative response (`favorite`, `active`, or equivalent) and update all presentation from it.
6. Separate animation from state: run an add/success animation only for inactive → active. Removal must clear filled artwork and not replay the add animation.
7. On failure, restore `wasActive`, refresh presentation, report the error, and clear the per-ID lock in `finally`.
8. Rebuild generated assets, run syntax checks and focused/full tests, then verify the live deployed asset contains a distinctive fix marker.

## Regression coverage

Cover rapid repeated taps, response disagreement with optimistic intent, removal clearing filled visuals, favorites-only removal, rollback after failure, and unrelated entities remaining interactive. Prefer behavior tests over string checks; generated static sites may also retain a small build assertion.

## Pitfalls

- Unconditional animation beside the toggle makes removal look active.
- Ignoring the response allows client/server divergence.
- Whole-list rerenders can detach the clicked node and leave stale classes or handlers; use targeted updates except when membership changes.
- A global lock harms unrelated cards; no lock permits double-tap races.
- Deploying source without rebuilding `dist` leaves production unchanged.
- Unit tests do not prove the live WebApp serves the new asset; fetch the deployed JavaScript and check a marker.

## Reference

For the <PROJECT> rapid-like regression, see `references/<PROJECT>-rapid-like-regression.md`.

## Completion checklist

- [ ] Exact rapid-interaction repro went red before the fix.
- [ ] Root cause is isolated at the client/server/presentation boundary.
- [ ] Per-entity serialization and authoritative response reconciliation exist.
- [ ] Add/remove animation behavior is distinct.
- [ ] Rollback clears in-flight state.
- [ ] Source and generated assets are syntax-checked.
- [ ] Relevant tests pass; unrelated failures are reported separately.
- [ ] Live deployed asset contains the fix and returns successfully.
