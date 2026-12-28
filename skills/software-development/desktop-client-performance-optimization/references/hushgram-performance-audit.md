# HushGram Performance Audit Notes

Use this as a compact starting checklist for a Tauri 2 + React + Zustand + Rust + TDLib client.

## Observed architecture pattern

- Frontend state commonly lives in one Zustand store.
- TDLib runs on a dedicated native thread and updates cross the Tauri event boundary.
- History is loaded through an `ensureHistory(chatId)` path and older pages through a `loadMoreHistory(chatId)` path.
- Media may be exposed through a `downloadFile` command and displayed in React.
- Uploads may be routed through a native command before being passed to TDLib as `inputFileLocal`.

## High-risk hotspots to inspect

1. Authorization-ready callbacks that call history loading for every visible chat.
2. `Promise.all` around per-chat `openChat` and `getChatHistory` calls.
3. Plain `messages.map(...)` over an ever-growing array.
4. Replacing a complete message array for one reaction or send-state update.
5. `arrayBuffer`, `Uint8Array`, `btoa`, base64 fields, or `data:<mime>;base64,...` in upload/download paths.
6. Native commands that read an entire media file and return bytes in JSON.
7. Broad Zustand selectors subscribed to `messages`, `photos`, or `chats`.
8. High-frequency TDLib events forwarded directly to the WebView.

## Recommended acceptance probes

- On authorization-ready, count history calls and assert no inactive chat receives one.
- Open one chat twice and assert one initial history request.
- Open a second chat and assert its history request occurs only after selection.
- Build a fixture with 1000 messages and assert DOM row count stays near viewport size plus overscan.
- Prepend an older page and compare the anchor message's viewport position before and after.
- Load an image/audio/video fixture and assert the rendered source is a controlled local URL, not a data URL.
- Upload a fixture and assert the IPC payload contains a validated path/reference, not file contents or base64.
- Test allowed media roots, `..` traversal, unrelated absolute paths, missing files, and cleanup.

## Reporting discipline

Report measured behavior separately from architectural recommendations. Distinguish:

- verified by command or runtime probe;
- statically inferred from source;
- not verified because credentials, native toolchain, or runtime access were unavailable.

Do not claim the client is faster based only on a passing build or a smaller bundle.
