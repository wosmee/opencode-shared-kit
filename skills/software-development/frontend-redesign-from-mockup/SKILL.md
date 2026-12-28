---
name: frontend-redesign-from-mockup
description: Use when rebuilding a UI to match a user's mockup image.
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [frontend, redesign, mockup, ui, css]
---

# Frontend Redesign from a Mockup

## When to Use

Use when the user wants an existing site or app rebuilt to match a concept image, screenshot, or design reference — especially when they say "сделай как на картинке", attach a design mockup, or ask for a visual overhaul.

## The core lesson (from a failed rebuild)

Never implement a design from an image you cannot actually see. Programmatic image analysis — pixel sampling for palette, edge detection for grid layout, brightness maps — is NOT design understanding. Doing this produced a result the user rejected outright and forced a full redo.

The reliable path:

1. Ask the user for a structured TEXT description of the image. A prompt that worked in practice: have another model describe the mockup as components top-to-bottom with exact hex colors, font styles, shapes (rounded-full etc.), button labels, and layout rules.
2. Implement strictly from that text, component by component.
3. Build locally and screenshot at the target viewport (mobile-first designs: emulate ~412px width via CDP `Emulation.setDeviceMetricsOverride`) before deploying.
4. Deploy only after approval if a previous attempt was rejected; deploy immediately only on explicit instruction.

## Exact Reference Component Requests

When a user provides a concrete component URL and says to make it «точь в точь», implement the reference directly instead of asking for another confirmation or offering a similar alternative. If the reference is a Uiverse component, its source may be embedded in the page HTML as an HTML-escaped `text` field; fetch and decode that source before adapting it. Preserve the existing element `id`, semantic/form behavior, handlers, and accessibility. Scope the copied CSS to the target component, change only the requested language and palette, and keep the original icon, pseudo-elements, shadows, focus/active states, and animation structure. For text split into per-letter spans, assert the first/last spans and built output rather than searching for a contiguous phrase. Deploy the actual generated artifact after source edits and verify the exact live URL separately from tests/builds.
When the user has previously overruled elements visible in their own reference image (renamed buttons, moved features, deleted sections), those corrections WIN over the description text. Before building, restate the override checklist back to the user and get confirmation — descriptions written by another model will still mention the original elements (e.g. a «Коллекции» button, plus-button, bottom search), and silently implementing them repeats the mistake.

## Bulk-edit safety for CSS files

- Do not excise large index ranges of a stylesheet between two anchor selectors. Styles for dialogs, footers, plans grids, and generation results often live physically inside that span even though they are unrelated to the section being replaced. Verify presence of key selectors (`#designDialog{`, `.generation-results`, `.plans-grid`, `footer{`, side-menu) after any bulk edit.
- Recovery when a bulk edit clobbered blocks: pull the pre-edit version from git (`git show HEAD:path/to/styles.css`) and append the missing tail back instead of rewriting everything from scratch.
- Mobile-shell layouts: keep dialogs, side menus, and bottom nav OUTSIDE the max-width shell wrapper; order matters (main → /shell → sideMenu → dock → floating buttons → dialogs).

## Verification pattern

1. Focused regression test updated first (assert new IDs/labels exist in page + script).
2. `node --check` source JS.
3. Local build (`node --check` built JS too), then file:// load with mobile viewport emulation: check card counts, new element presence, computed background color vs expected hex.
4. Headless-browser caveat: programmatic `window.scrollTo` may not dispatch scroll events in CDP-driven Chrome; test scroll-hide/show logic via `dispatchEvent(new Event('scroll'))` instead of concluding the handler is broken.
5. Deploy, then verify live HTML contains the new markers (curl through DNS resolution if needed).

## Pitfalls

- Test assertions must match how code creates elements: `className = "x"` produces no `class="x"` literal in the script — assert the class name string, not an attribute pattern.
- Renamed UI strings break existing tests (`Случайный порядок` → `Случайный`); update tests in the same pass as the UI text.
- When a redesign renames/removes dock buttons, audit app.js for every old-ID querySelector before running — missing DOM nodes throw at load and kill all later handlers silently.

## Worked example

Full case study of this rebuild (confirmed palette, <USER>'s standing UI overrides, support-request pipeline site→bot, gotchas): see `references/<PROJECT>-visual-redesign.md`.
