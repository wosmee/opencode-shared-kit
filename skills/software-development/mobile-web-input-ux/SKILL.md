---
name: mobile-web-input-ux
description: Use when fixing mobile web keyboard and input behavior.
version: 0.1.0
author: Hermes curator
license: MIT
platforms: [windows, linux, macos]
metadata:
  hermes:
    tags: [mobile, web, keyboard, input, ux]
---

# Mobile Web Input UX

## When to Use

- Use for mobile web search, filter, form, or Web App input focus and virtual-keyboard behavior.
- Use when an input rerender, IME action, native search control, or embedded browser behaves differently from desktop.

Use this class-level skill when a mobile web form, search field, filter field, or Web App input has focus, virtual-keyboard, IME, submit, or touch interaction issues.

## Workflow

1. Identify the exact input and its user-visible completion action. Distinguish free-text live filtering from an explicit submit/search action.
2. Keep live behavior on `input` when appropriate, but add an explicit keyboard completion path. For `type="search"`, handle both keyboard events and the native `search` event because mobile browsers and embedded WebViews do not expose identical event sequences.
3. On Enter or the IME Search action, call `preventDefault()` when preventing form submission is intended, then call `event.target.blur()` to release focus and request virtual-keyboard dismissal.
4. Also handle the `search` event with `event.target.blur()` so the built-in clear/search affordance gets the same behavior.
5. Do not force focus back during rerender. Rendering results must preserve the user's input value and must not call `.focus()` unless explicitly required by the UX.
6. Add a regression assertion for each required handler in the source asset, then rebuild the deployable asset rather than editing generated output manually.
7. Run the focused test, syntax-check the generated JavaScript, and verify the deployed live asset contains the handlers. A successful upload alone is not proof that the public site serves the intended JavaScript.

## Implementation pattern

```js
input.addEventListener("input", event => {
  state.query = event.target.value;
  renderResults();
});
input.addEventListener("keydown", event => {
  if (event.key === "Enter" || event.key === "Search") {
    event.preventDefault();
    event.target.blur();
  }
});
input.addEventListener("search", event => {
  event.target.blur();
});
```

Use the same pattern for filter inputs when their keyboard completion should close the keyboard. If the field is inside a form where Enter must submit, preserve the submit semantics and dismiss focus in the submit handler instead of preventing the event.

## Verification

- Assert source HTML has the expected `type="search"` input and source JS has `keydown` plus `search` dismissal handlers.
- Build the site and run `node --check` on the generated JS.
- Verify the live JavaScript by fetching it with a cache-busting query and checking the exact behavior markers.
- Test in the actual delivery container (Telegram Web App or embedded browser), not only in a desktop browser.

## Pitfalls

- Handling only `keydown` misses the native search control path on some mobile browsers.
- Handling only `search` misses IME Enter/Search paths.
- Calling `blur()` only after a delayed render can leave the keyboard open or cause a visible focus jump.
- Updating only `dist/app.js` is not durable; generated output will be overwritten by the next build.
- A deployment URL or HTTP 200 does not prove the main production hostname serves the new asset; fetch the production hostname and inspect its contents.

## Session detail

See `references/catalog-search-keyboard-dismissal.md` for the validated catalogue implementation and verification evidence pattern.
