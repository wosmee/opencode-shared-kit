---
name: visual-redesign-sketches
description: Use when proposing a new site look via HTML mockup variants.
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [windows]
tags: [design, sketch, html, redesign, variants]
---

## When to Use

- The user wants a new look/design for an existing site but has no concrete direction, or asks for "2-3 design variants / drafts to compare".
- Not for building the final production redesign — that happens after the user picks a direction.

# Visual Redesign Sketches

Use when the user wants to change a site's visuals but has no concrete direction: build 2–3 complete standalone HTML variants for comparison instead of describing options in text. Load `sketch` for the full method (intake → variants → head-to-head); this skill adds what that bundled skill gets wrong or omits on current Hermes sessions.

## Verification (the bundled `sketch` skill's commands are outdated)

There are no `browser_navigate` / `browser_vision` tools. Verify with `browser_exec`:

```
new_tab('file:///E:/proj/sketches/001-name/index.html'); wait_for_load()
js("document.title + ' | cards: ' + document.querySelectorAll('.card').length")   # structure
js("getComputedStyle(document.body).background.slice(0,60)")                       # style actually applied
capture_screenshot()                                                               # path for a vision-capable channel
js("document.querySelector('.fav').click()")                                       # interaction test,
# then assert the counter/state changed via js()
```

You cannot view screenshots yourself — combine DOM assertions (`js()`) with `capture_screenshot()` paths, and click-test every interactive element you shipped. Fix and re-check until both pass.

## Fetching the live site first

Mine the production page for real copy (headings, nav labels, pricing, section list) so variants feel real rather than lorem. On this Windows host:

- Local DNS may not resolve some Cloudflare `*.pages.dev` hosts. Resolve via `curl -s "https://dns.google/resolve?name=<host>&type=A"`, extract the IP from `"data":"..."`, fetch with `--resolve <host>:443:<IP>`.
- **MSYS curl pitfall:** `curl -o <file>` fails with exit 23 even when the directory is writable (`touch` succeeds, piping works). Write downloads with shell redirection: `curl ... > file`.

## Variant craft rules

- Self-contained single `index.html` per variant: inline `<style>`, Google Fonts `<link>`, no build step. Realistic Russian copy if the site is Russian.
- Placeholder photos = pure-CSS gradients/conic-gradients tuned to each item's name; don't hotlink production images.
- Ship real interactivity: working favorite hearts with counters, filter chips, hover states — not frozen images.
- Make variants differ by stance (typography system, palette temperature, layout grammar), never by accent color alone.
- Present a comparison table with an opinionated recommendation at the end.

## User preferences (learned, apply by default)

- No dark/black backgrounds unless explicitly requested — light warm palettes only.
- User browses inspiration galleries (land-book.com, framer templates, Pinterest) in parallel while you build; deliver finished drafts, don't wait for their input.
- Keep drafts outside the production repo until the user picks a direction; record chosen directions in the project's own note/skill if one exists.

## CRITICAL: never implement a reference image without actually seeing it

Aug 2026, <PROJECT>: <USER> sent a concept screenshot and asked for the redesign "as on the attached picture". No image-vision tool was available that session; the design was built from programmatic pixel analysis (palette extraction, grid-edge detection) plus his textual change-list. It shipped straight to production and he rejected it as nothing like the concept. Hard rules from that failure:

1. **Never deploy an unviewed design interpretation to production.** Draft locally, show the user (screenshot paths + local file), get explicit approval first — even when they say "приступай" / go ahead.
2. Pixel statistics may SUPPLEMENT but never replace a verbal description of the image. When you cannot view images this session, say so plainly and ask the user to describe what matters most in the picture: card style, button shapes, header treatment, background treatment, mood, which elements are most important.
3. His textual functional requirements (which buttons go where) describe behavior, not visual style — do not treat them as sufficient to reproduce a look.
4. If the user then says the result is bad: acknowledge directly without excuses, ask them to name the specific visual gaps (or re-send with descriptions), and rebuild as a local draft before any redeploy. Do not burn more deploys on guesses.

## references/

- `references/<PROJECT>-directions.md` — approved <PROJECT> redesign directions, palette/font specs, and sketch locations. Read before any new <PROJECT> visual work so existing directions are reused instead of reinvented.
