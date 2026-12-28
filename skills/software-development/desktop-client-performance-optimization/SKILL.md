---
name: desktop-client-performance-optimization
description: "Use when optimizing Tauri or WebView desktop clients."
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [windows, macos, linux]
metadata:
  hermes:
    tags: [performance, desktop, tauri, react, webview, virtualization, tdlib, ipc, media]
    related_skills: [systematic-debugging, test-driven-development, requesting-code-review]
---

# Desktop Client Performance Optimization

## When to Use

Use when optimizing a Tauri/WebView desktop client with a native backend, especially when it loads histories or feeds, renders long dynamic lists, or transfers media across IPC.

Use this skill when making a desktop application lighter, faster, or more responsive, especially when a WebView frontend communicates with a native backend over IPC and the backend owns a stateful SDK such as TDLib.

## Core principle

Optimize the amount of work the application performs, not only the size of the bundle. Measure startup, first interactive render, first useful content, scroll smoothness, memory, CPU, IPC volume, and media transfer size before claiming an improvement.

A small JavaScript bundle does not compensate for loading too much history, rendering too many DOM nodes, copying binary data through JSON IPC, or waking the entire UI for every backend event.

## Workflow

1. **Map the data flow before editing.** Trace startup/authentication, list loading, selection of an item, history loading, backend events, media download, media display, and file upload. Locate every caller of the suspected hot path.
2. **Establish a tight measurement loop.** Record at least cold start to interactive UI, auth-ready to first useful content, open-item to first content, memory after media browsing, and scroll behavior with a large dataset. Use a deterministic fixture or trace where live credentials are unavailable.
3. **Rank bottlenecks by user impact.** Prefer removing unnecessary work, reducing payloads, and limiting rendered state before micro-optimizing compilation or CSS.
4. **Change one performance boundary at a time.** For each change, add a focused regression test or deterministic probe, run the baseline, implement, and compare the result.
5. **Verify the complete path.** A successful build is not proof of a faster client. Exercise startup, item selection, pagination, new events, media display, upload, and error handling.

## High-value patterns

### Demand-driven history and data loading

Do not prefetch history for every visible chat/item merely because it is allowed by a filter. Load summary metadata first, then load full history only for the active item. If prefetch is justified, make it explicit, bounded, cancellable, and delayed until the UI is interactive.

Required invariants:

- opening an item loads its history once;
- reopening an already loaded item does not duplicate the request;
- older-page pagination remains functional;
- prepending older records preserves scroll position;
- new records do not force the user to the bottom while they read older content.

Do not leave an unbounded background `Promise.all` under a different function name.

### Virtualize long, dynamic lists

For message/feed/history views, render only the visible window plus overscan. Use a mature virtualizer when available. Message rows are usually variable-height, so use measurement rather than a fixed-height approximation.

Include separators, loading rows, and other non-message elements in a stable flat render-item model, for example:

- `day-separator:<date>`;
- `message:<stable-message-id>`;
- `typing:<scope>`.

Use stable keys, preserve scroll position when prepending, and remeasure after images, video metadata, replies, reactions, or font loading change row height. Test with long text, media, replies, reactions, and 1000+ records.

### Normalize high-churn state

Avoid replacing a whole chat or message array when one message, reaction, status, or unread counter changes. Prefer normalized state such as records by ID plus ordered ID lists, or narrowly scoped selectors. Components should subscribe to the smallest relevant slice rather than a complete `photos`, `messages`, or `chats` object.

Batch or throttle low-value update classes such as file progress, typing, and presence when each low-level event does not represent a distinct user-visible change. Preserve important events such as new messages, send success/failure, authorization, and chat order changes.

### Keep binary data out of JSON IPC and UI state

Do not read a media file into JavaScript, convert it to base64, send it through JSON IPC, decode it in Rust, then return another base64 string for display. This creates multiple copies, increases payload size, and causes avoidable memory pressure.

Prefer:

- native file selection that yields a path or controlled file handle;
- TDLib/native downloads into an application-controlled directory;
- a Tauri asset/custom protocol or another restricted local URL mechanism;
- `<img>`, `<video>`, and `<audio>` loading the resource directly;
- UI state containing only a URL/reference, loading state, error state, and bounded cache metadata.

For uploads, pass a validated local path to the native layer and use TDLib's local-file input. Remove temporary upload files only after the native SDK no longer needs them.

### Secure local media URLs

Only expose files under controlled application data directories. Normalize paths and reject traversal, absolute paths outside the allowed roots, and any platform-specific escape. Keep capabilities minimal. Do not trade path safety or CSP for speed. Add tests for allowed paths, traversal attempts, unrelated absolute paths, missing files, and cleanup/TTL behavior.

### Cache deliberately

Use lazy loading and deduplication per file ID. Bound in-memory URL/reference caches with an LRU or a clear lifecycle. Prefer thumbnails for list views and full-size media only when opened or visible. Never let a long-lived store accumulate unlimited data URLs or decoded binary strings.

## Tauri/WebView guidance

- Treat every `invoke`/event payload as a cost boundary.
- Keep high-frequency native events out of React unless the current screen needs them.
- Use local resource URLs instead of returning file bytes through `invoke`.
- Audit capabilities whenever adding file or protocol access.
- Do not assume Tauri's small executable implies low runtime memory; WebView DOM size and media copies dominate many workloads.
- Keep Rust/TDLib work off the UI thread, but also control the number and size of requests sent to that thread.

## Verification checklist

- [ ] Baseline measurements captured before changes.
- [ ] Startup does not load full data for dozens of inactive items.
- [ ] Active-item history is demand-driven and deduplicated.
- [ ] Large lists are actually virtualized, not merely hidden with CSS.
- [ ] Variable row heights and media remeasurement work.
- [ ] Prepend pagination preserves scroll position.
- [ ] New events do not cause unrelated full-list rerenders.
- [ ] Binary media does not cross JSON IPC as base64.
- [ ] UI state does not hold large binary strings.
- [ ] Local file exposure is path-safe and capability-scoped.
- [ ] Typecheck/build/tests pass; unavailable checks are reported honestly.
- [ ] Manual verification covers startup, selection, pagination, media display, upload, and failure paths.

## Pitfalls

- Optimizing bundle size before measuring runtime work.
- Prefetching every visible item because it feels faster.
- Using fixed-height virtualization for variable-height messages.
- Keeping an unbounded history array in memory after adding virtualization.
- Returning local file bytes as base64 because it is simpler than configuring a resource protocol.
- Replacing data URLs with unrestricted filesystem URLs.
- Treating a passing build as proof of a performance improvement.
- Adding a heavy state or virtualization library without checking existing dependencies and measuring the result.

## Related support material

See `references/hushgram-performance-audit.md` for a concise audit checklist and findings pattern for a Tauri + React + TDLib client.
