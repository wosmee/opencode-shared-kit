---
name: design-workflow
description: Use when making interface design changes.
---

# Design workflow

## Always-on routing

Treat any request involving a website, frontend, UI, UX, landing page, redesign, styling, typography, layout, animation, or component appearance as a design task even when the user does not say “design”. Load the relevant specialist skills before editing or proposing implementation; never wait for a reminder.

- Load `impeccable` for an existing interface, critique, refinement, UX, accessibility, responsive behavior, performance, or polish.
- Load `auteur` for a new distinctive, cinematic, editorial, expressive, or multi-screen experience.
- Load `frontend-design` for visual direction, typography, palette, composition, and avoiding generic template output.
- Combine them when the task spans these concerns; do not load unrelated design skills just because they exist.

## Procedure

1. Classify the request as existing-surface refinement, new visual direction, or both.
2. Load the matching specialist skill(s) and follow their required setup and playbook before changing UI code.
3. Inspect the incumbent visual truth and project context before editing; preserve explicit product constraints and pinned aesthetics.
4. Make the smallest coherent set of changes that establishes a clear visual point of view, hierarchy, responsive behavior, and accessible interaction states.
5. Verify the rendered result at desktop and mobile sizes (or the shipped native device classes), not only source code. Use the specialist skill’s bounded screenshot/critique workflow.
6. Report what changed and what was verified briefly; do not claim visual quality from a successful build alone.

## Pitfalls

- Do not treat “make it nicer” as permission to apply a random trendy style; choose a coherent direction first because isolated decoration produces visual noise.
- Do not stop at a clean build or static source review; responsive and runtime defects only appear in the rendered surface.
- Do not ask whether to load the design skills when the task clearly matches; automatic routing is the default unless scope genuinely conflicts.
- Do not use the cinematic/new-world workflow for a narrow bug fix in an established interface; it adds cost without improving the requested surface.
