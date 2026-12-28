---
name: ai-catalog-prototyping
description: "Use when building AI-assisted image catalogs with filters."
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [windows, linux, macos]
metadata:
  hermes:
    tags: [ai, catalog, image-ingestion, metadata, filters, prototype]
    related_skills: [systematic-debugging, test-driven-development]
---

# AI Catalog Prototyping

Use this skill when a project needs an image catalog whose records are enriched by AI, searchable through filters, manually reviewable, and later exposed through a bot or admin UI.

## When to Use

Use this skill for AI-assisted image catalogs with bulk image ingestion, controlled metadata, filters, human review, and a later bot or admin interface.

## Core workflow

0. **Resume before re-scoping.** When the user asks to continue an existing bot/catalog project, first recover prior decisions from session history **and the project’s known Obsidian note** when available, then inspect the actual repository. Do this before asking even a single product or scope question. Do not ask the user to repeat requirements already recorded. State the recovered scope briefly and proceed from the last agreed artifact. Keep the project bot separate from any Hermes/Telegram gateway bot.
1. **Separate deliverables.** Distinguish the data/backend foundation, admin interface, end-user bot/app, and AI provider integration. Never describe a database module or a cloned template as a finished bot or admin panel; verify each artifact exists and runs before claiming completion.
2. **Use only agreed folder hints.** If the user wants folder organization, use the minimal agreed structure `photos/<shape>/<length>/`. Do not invent or require extra folders for decor, style, technique, or design subtypes. Treat folder values as hints, preserve them as provenance, and let AI verify them; flag disagreements for review.
3. **Keep source files flat within each hint folder.** Do not require filenames to encode metadata. All other metadata belongs in the database, not in more nested directories.
3. **Create one record per image.** Store image paths/URLs separately where practical; store metadata and provenance in the database.
4. **Use orthogonal metadata dimensions.** Do not force ambiguous concepts into exactly one category. Prefer shape, length, colors, mood/style, technique, decorative elements, and recognizable design type. A term may be represented in more than one dimension when useful.
5. **Normalize vocabulary.** Maintain canonical Russian labels and aliases. AI selects from approved values and must not silently invent categories. For a user-facing categorical filter whose requirement is an exact number of options, make the option list a fixed application constant (not a distinct-value query), normalize all accepted aliases into those categories, and verify the running UI shows the exact count.
6. **Bulk-enrich once.** On import, AI proposes a Russian title, description, tags, and uncertainty. Persist results so browsing/filtering do not call the model repeatedly.
7. **Human review before publication.** Imported records start as drafts. Provide edit, save, cancel, and re-analyze actions for title, description, tags, and source. Support batch publication after review.
8. **Separate providers and protect secrets.** An external app is a separate API client. Never assume the agent's current chat token, subscription, or internal credential can be reused automatically. Configure a supported API endpoint and server secret; verify vision and image-generation capabilities first. If a bot token is pasted into chat or any other exposed channel, treat it as compromised: revoke/rotate it immediately, never use it, and create a local `.env.example` plus an ignored `.env` workflow without writing the real secret into project files.
9. **Control costs.** Cache analysis, avoid reprocessing unchanged images, add retry/error states, and apply quotas to interactive generation. Image analysis and image generation are separate costed operations.

### Canonical AI metadata and exact-image deduplication

Normalize model output at the application boundary rather than trusting prompt compliance alone. Maintain a canonical Russian vocabulary plus aliases for shape, length, colors, style, technique, decor, and design types; normalize case and whitespace, map aliases, remove empty tags, and deduplicate tags after mapping. Keep overlapping concepts when valid (for example, френч may be both technique and design type), but do not preserve English or duplicate variants as separate filter values. Extend scalar normalization to common model outputs such as `short`/`medium`/`long`, not only Russian grammatical variants.

Use a content hash as an idempotency and deduplication key. Check the SHA-256 hash before any vision request and before creating a catalog record: if an identical file already has a record at another path, delete the newly imported duplicate, do not call AI, do not create a second card, and report a separate duplicate count. Preserve same-path unchanged files as ordinary cached skips. Expose duplicate handling in single-photo uploads as well as batch/local/channel imports, with user-facing feedback that no AI request was spent.

Prompts should require Russian canonical values, explicitly permit legitimate cross-dimension overlap, and instruct the model to use `неизвестно` instead of inventing details when a feature is not confidently visible. Tests must cover alias mapping, case-insensitive tag deduplication, exact duplicate deletion, zero additional analyzer calls, and unchanged-file caching.
10. **Build a thin vertical slice.** Start with database create/edit/filter behavior and tests, then admin UI, then bot/app, then AI enrichment. Verify each slice with real execution before claiming it exists. **Treat an API method and a Telegram control as separate artifacts:** a manual “re-analyze” requirement is not complete merely because an importer can call the analyzer; implement the visible handler/button and exercise it against the running bot before reporting that user-facing capability as done.
11. **Conserve API usage deliberately.** Prefer local deterministic work and SQLite queries before external AI calls. Batch independent inspections and requests, avoid repeating context lookups, cache image analysis by content/version, and invoke AI only for explicit enrichment or generation actions. Record when an API call is actually required; do not call AI merely to display cached catalog data.
12. **Rotate image-generation credentials deliberately.** See `references/telegram-ai-operations.md` for the environment-variable contract, safe presence checks, and restart requirement. When an OpenAI-compatible image endpoint has independent API keys, keep the primary and secondary keys in environment variables (for example `IMAGE_AI_API_KEY` and `IMAGE_AI_API_KEY_2`), construct one client per nonblank unique key, and use a lock-protected round-robin selector for concurrent generation requests. Keep vision-analysis credentials separate unless the provider explicitly supports the same capability. Never print or commit keys. Verify that keys have independent quotas; two keys under one billing pool may not increase total capacity. Test the distribution with fake clients and test the single-key fallback. When an OpenAI-compatible image endpoint has independent API keys, keep the primary and secondary keys in environment variables (for example `IMAGE_AI_API_KEY` and `IMAGE_AI_API_KEY_2`), construct one client per nonblank unique key, and use a lock-protected round-robin selector for concurrent generation requests. Keep vision-analysis credentials separate unless the provider explicitly supports the same capability. Never print or commit keys. Verify that keys have independent quotas; two keys under one billing pool may not increase total capacity. Test the distribution with fake clients and test the single-key fallback.
13. **Enable SQLite WAL as a measured concurrency improvement.** In every connection factory, set a bounded `busy_timeout` and enable `PRAGMA journal_mode = WAL`; do not assume a test-only connection changed the live database. Verify the actual working DB reports `wal` after initialization, close verification connections on Windows before temporary-directory cleanup, and rerun the complete test suite. Explain that WAL improves reader/writer coexistence but does not replace a server database or solve unbounded concurrent writes.
14. **Gate mixed-source ingestion before catalog creation.** When importing from a Telegram channel or other mixed feed, treat posts as untrusted media: download only supported still-image files, skip videos/documents, deduplicate by content hash, then run a relevance classifier before detailed tagging. Persist or report `accepted`, `rejected`, and `needs-review` counts; never create a published card for an uncertain or irrelevant image. Keep classifier control fields (for example `is_manicure_photo` and confidence) separate from the catalog's `create_design` payload, and add an integration test using the exact analyzer output to catch unexpected keyword fields.

### Mixed Telegram/channel ingestion
12. **Gate mixed-source ingestion before catalog creation.** When importing from a Telegram channel or other mixed feed, treat posts as untrusted media: download only supported still-image files, skip videos/documents, deduplicate by content hash, then run a relevance classifier before detailed tagging. Persist or report `accepted`, `rejected`, and `needs-review` counts; never create a published card for an uncertain or irrelevant image. Keep classifier control fields (for example `is_manicure_photo` and confidence) separate from the catalog's `create_design` payload, and add an integration test using the exact analyzer output to catch unexpected keyword fields.

### Taxonomy migration, auditability, and safe prompt evaluation

Treat taxonomy cleanup as a distinct **zero-AI migration** before requesting a costly re-analysis. AI output commonly contains grammatical variants, `е/ё` variants, transliterations, singular/plural variants, and near-duplicate concepts. Maintain per-dimension alias maps (rather than one global map): a term may map differently in colors, decor, technique, and design types. Apply the same canonicalizer at every write boundary (`create`, AI update, and manual update) and provide an idempotent migration that normalizes existing SQLite rows. Test both new writes and deliberately legacy/raw rows, because a normal constructor may already hide the migration case.

Before bulk re-analysis, produce a deterministic vocabulary report from the live database: record total cards and unique values/counts by each metadata dimension. Run the normalization migration, report the number of changed cards and the before/after vocabulary counts, then only re-analyze a labelled evaluation sample if it proves a material improvement. Do not use a full-catalog re-analysis merely to correct aliases that deterministic normalization can fix.

**When introducing a visually distinct category that existing AI labels commonly conflate** (for example, an unusual nail shape previously tagged as a common shape), make it an end-to-end taxonomy change before re-analysis: (1) add one canonical Russian label plus singular/plural and English aliases to the shape normalizer; (2) include it in the vision prompt with concrete positive visual cues and an explicit contrast against the commonly confused label; (3) write and run a failing test proving alias normalization and filtering; (4) apply an idempotent legacy-value SQL normalization if aliases may already exist; and (5) back up the live SQLite file, select the affected cards by their **existing canonical label**, and re-analyze every selected local image with the updated prompt. Persist analysis fields and a new analyzed-at time only for successful calls, log every card ID/result/error, then query and report the resulting shape counts. Restart and verify the polling bot only after the batch has completed.

When re-analysis may take longer than an interactive tool window, run it as a tracked background process with a completion notification rather than blocking or declaring it finished early. Do not report a final migration result until its summary and the live database query are available.

When a prompt-evaluation sample produces broad disagreement with stored metadata, **do not treat the number of changed fields as evidence of improvement**. Inspect representative deltas field-by-field for visual correctness before any bulk write: a stricter prompt can remove hallucinated technique claims yet regress shape/length or discard useful specific tags. Keep evaluation read-only and write its results to a local JSON report.

For a safe owner-review loop in a Telegram catalog, show a `Переанализировать` action only to an authorized owner. The action must: (1) re-run vision on the card's local file, (2) display an explicit before/after preview of title plus changed metadata, (3) offer **apply** and **keep prior** callbacks, and (4) save an immutable audit row only when the owner applies the proposal. Store the pending proposal in per-user state and reject stale or mismatched callbacks. Do not make the action public, and do not overwrite a card merely because a new model response exists. Re-send the current card after a decision so the interaction remains self-contained.

Prompts should never include a literal fallback phrase as a valid enumerated value (for example, “another precise Russian type”): models may copy it into persisted metadata. Describe open-ended categories outside the allowed-value examples, then reject or normalize known prompt-artifact phrases at the application boundary.

### Shape-reference calibration from expert descriptions

When the owner supplies detailed textual definitions for visually similar categories, treat them as a calibration specification rather than as model fine-tuning data. Convert each definition into a compact, observable cue set and explicit pairwise contrasts. Put the cue set in the vision prompt before the allowed-value list, instruct the analyzer to inspect geometry first, and keep `неизвестно` as the fallback when the relevant edge or sidewall is not visible.

For nail shapes, preserve these distinctions: `балерина`/`гроб` has a flat tip plus strong side taper; `острый квадрат` has a flat tip, sharp 90° corners, and nearly parallel sides; `мягкий квадрат` has a flat tip with rounded corners; `круг` is a short, broad semicircular arc; `овал` is a longer, narrower ellipse with gradual taper. Do not encode these as mutually exclusive prose alone: add canonical aliases at the application boundary, including English aliases and grammatical variants, so filtering and persisted AI output use one Russian label.

Add regression tests for both (a) alias normalization/filtering and (b) presence of each reference shape's discriminative cues in the actual prompt guidance. Run the focused tests first and then the complete suite. This validates the integration without pretending that prompt changes equal a fine-tuned model. Use a labelled photo evaluation sample next; inspect field-level visual correctness before any bulk rewrite, especially for shape confusions.

Reference: `references/shape-reference-calibration.md` contains the compact cue matrix and evaluation checklist.

For a Telegram user-client collector, obtain `api_id` and `api_hash` from `my.telegram.org` by creating a **Desktop** application. Keep them in the local ignored `.env` (`TG_API_ID`, `TG_API_HASH`, `TG_PHONE`); never request or store the login code, 2FA password, or `api_hash` in chat. Use a local Telethon session file, add `*.session` and `*.session-journal` to `.gitignore`, and perform the first login interactively in the local console. The collector must enforce a hard published-card cap before downloading each message and stop when the cap is reached.

AI-provider exhaustion is an operational stop condition, not a normal rejected image. Catch quota/rate-limit/insufficient-balance/auth failures distinctly, stop the collector immediately, write a local alert artifact, and report that the `AI_API_KEY` or provider balance must be replaced/refilled. Do not continue downloading media while analysis cannot run. Resume only after the key/balance is fixed; content-hash caching makes already-processed files idempotent. A reliable catalog collector must not equate “downloaded image” with “catalog-worthy manicure.” Use this order:

1. discover posts and media types;
2. download still images only;
3. reject duplicate content before AI;
4. classify “actual manicure/nail-design photo” versus advertisement, product-only image, poster, face/body-only image, or other unrelated content;
5. send only accepted images to detailed metadata extraction;
6. persist provenance (`channel`, message/post ID, source URL, rights/review state) and an auditable rejection reason.

The classifier threshold is a product setting, not a guarantee of perfection. Use a review band for borderline cases, and test both obvious advertising and real manicure fixtures. A feed collector is not complete until a repeat run is idempotent and the database count matches accepted files.

Pitfall: if the analyzer returns classification metadata alongside title/tags, do not pass the whole dictionary into the catalog constructor unless the schema explicitly contains those fields. Map enrichment fields deliberately and test the real return shape; otherwise runtime imports can fail even while simplified fake-analyzer tests pass.

## Recommended MVP data model

A minimal record includes:

- id, title, Russian description
- image path/URL
- source URL, source type, rights/review state
- shape and length
- colors (multi-value)
- style/mood
- technique (multi-value)
- decor (multi-value)
- design types (multi-value)
- status: draft, published, hidden, needs-review
- created/updated timestamps
- optional AI metadata: model, prompt/version, confidence, analyzed-at

SQLite is suitable for a local first prototype; migrate to PostgreSQL when concurrent hosted use justifies it.

## Taxonomy pitfalls

- “French” can be a technique, recognizable design type, or user-facing filter label. Preserve information instead of arguing for one universal classification.
- Use aliases and search mappings rather than uncontrolled labels such as `френч`, `французский маникюр`, and `French`.
- If AI is uncertain, use `неизвестно` or `нужна проверка`; do not fabricate precision.
- Keep user-facing labels in Russian even if internal prompts or aliases use English.

## Provenance and rights

Do not build a scraper that downloads third-party Pinterest images by default. Prefer owned, licensed, or permissioned images. If an external reference is retained, store its URL and rights/provenance state. Make source fields part of review.

## Context recovery and project continuity

When resuming an existing bot or catalog project, first recover prior decisions from session history and connected project notes before asking product questions again. Inspect the actual repository and distinguish clearly between a downloaded template, a partial implementation, and a verified runnable bot. Restore the agreed scope briefly, then proceed from the last real artifact. Keep the project bot separate from any Hermes/Telegram gateway bot.

**Do not re-scope from memory gaps.** If the user says the purpose and functions were already discussed, treat that as a correction: search session history and project notes, inspect the repository, and report the recovered requirements plus the exact last completed artifact. Do not ask the user to repeat requirements unless both history and notes are genuinely unavailable. Record current implementation status and the next concrete step in the project note so a future session can resume from the artifact rather than a vague product summary.

For a Telegram bot, treat the end-user bot as a separate deliverable from the catalog backend. Build a thin vertical slice: prove catalog persistence/filtering with tests, then add the Russian menu and handlers, then image ingestion, and only after that integrate AI generation. Report each layer separately.

### Telegram support and bug-report flow

For a bot intended for tester/dogfooding use, include a visible support action in the main menu, not only an undocumented command. The support flow should:

1. Set a per-user `support_active` state after the button callback.
2. Explain what information to include: action taken, expected result, and observed result.
3. Accept the next text message, forward it server-side to the configured admin/support chat, and include sender identity plus Telegram user ID.
4. Clear the state after one submission and send the user a confirmation with a return-to-menu keyboard.
5. Handle missing/invalid support configuration gracefully without exposing internal errors.

Add a focused UI test asserting both the Russian button label and callback data. Add a handler-flow test where practical, including state clearing and forwarding. Keep support routing configured through an environment variable such as `ADMIN_TELEGRAM_USER_ID`; never hard-code a personal chat ID. Verify the feature on the running bot after restart, not only by importing the keyboard function.

Avoid claiming a live restart succeeded until the actual process is confirmed running and using the project's valid dependency environment. A successful unit test run alone does not prove Telegram polling is active.


A catalog card must be a self-contained interaction surface: place navigation, favorites, filters, and return-to-menu actions **under the photo card itself**, never on a separate control message above it. Otherwise the user must scroll through chat history to navigate.

For photo cards, validate the installed `python-telegram-bot` version's media-edit/upload path before promising in-place replacement. If `edit_message_media` is unreliable with a local upload, use the robust fallback: delete the current card message and immediately send its replacement with the same inline keyboard. This does not preserve Telegram's message ID, but leaves exactly one current card at the bottom of the chat. Never call delete-and-send an in-place edit.

When a user reports a button as a no-op, inspect the live bot-process log before guessing: Telegram can receive the callback while the response action (especially an image upload) fails. Add a focused regression test for the message-replacement helper as well as normal catalog tests.

### Telegram visual design and copy polish

When a user says the bot feels скучно, однотонно, or visually flat, treat this as a product/UI task rather than merely adding random emoji. Ask for the desired direction only when it materially affects implementation; a useful combined default for a beauty catalog is **soft premium + vivid beauty**: warm, expressive Russian copy with restrained decorative emoji.

1. Establish a small visual language before editing: one product name/identity, a few recurring accent emoji, and consistent hierarchy markers. Avoid assigning an emoji to every word or mixing unrelated symbols.
2. Improve both surfaces separately: conversational copy (welcome/menu/card captions) and inline keyboards. Telegram inline buttons support emoji and should use concise, parallel labels; keep navigation and actions visually grouped under the relevant card.
3. Preserve functional callback data and authorization while changing labels. Add focused tests for the new copy/visual identity and retain existing keyboard behavior tests.
4. Use Markdown/HTML formatting deliberately and test the raw strings. Decorative formatting must not break existing assertions or Telegram parse-mode syntax.
5. Verify the real runtime after code changes when the user expects to see them in Telegram: tests prove code behavior, but a running polling process must be restarted and checked separately. Do not claim the live bot changed if only files/tests were updated.

Pitfall: visual variety is not the same as noise. Prefer a coherent palette such as `✨ 💅 🎨 🌸 🌷 🎀` and consistent headings over arbitrary emoji on every button.

### Global Telegram command navigation

A persistent Telegram command menu is a separate navigation layer from inline keyboards. Users should be able to open the `/` command picker and jump to every public bot section regardless of the current conversation state, so they never need to scroll back to find an old button.

1. Define one canonical command specification (command + Russian description) and use it for registration and tests. Public commands should cover the actual public sections, for example `/menu`, `/catalog`, `/ideas`, `/favorites`, and `/support`.
2. Register commands with Telegram through `set_my_commands` during application startup (for `python-telegram-bot`, use the application post-initialization hook). Verify them with the live `getMyCommands` Bot API endpoint after the bot has restarted; local handler registration alone does not update Telegram's picker.
3. Give every command a direct handler that starts its section without relying on a prior inline callback. Commands must work during transient modes such as upload, AI-generation reference collection, or support-message capture. Starting a different mode should deliberately initialize the state needed by that flow.
4. Keep privileged commands out of the public command list. If a command such as `/upload` is admin-only, authorize the handler too; optionally assign an expanded command list only to the administrator using a chat/user-specific Bot API scope.
5. Retain inline “Меню” buttons on cards and workflows: commands complement them, rather than replacing the immediate contextual controls.

Test the command specification for both regular and admin users before implementation, then run the full suite. For live deployment, check Bot API access through the bot's configured proxy if applicable, ensure precisely one polling process owns `getUpdates`, restart that process from the repository root (for package imports, prefer `python -m app.bot` over executing `app/bot.py` directly), and confirm it remains alive after registration.


For a Telegram catalog, keep the end-user flow concrete and image-first: selecting a published design should send the actual local image when present, a Russian caption, and inline actions such as favorites. Do not claim cards are connected merely because database rows contain paths; verify that the bot resolves the stored relative path against the repository root and that the file exists.

Implement favorites as a separate per-user relation (`user_id`, `design_id`, unique composite key), not a field on the design. Test the full toggle lifecycle: initially absent → add returns true → present in the user's list → remove returns false → list is empty. Keep unpublished designs out of the user-facing favorites query.

Filters should remain orthogonal and query metadata, not directory structure. Cover scalar dimensions (shape, length, style) and multi-value JSON dimensions (colors, decor, technique, design type) in one integration-level catalog test. When expanding an existing method signature, preserve backward-compatible positional arguments where practical.

After importing real photos, run the importer against the working database and verify both import counts and the database/file count relationship. A repeat run should produce zero new drafts and report all existing images as skipped.

### Role-based access control (RBAC) for multi-sided catalogs

When a catalog adds contributors, masters, moderators, or paid access, define the role model **before** adding menu buttons. Keep role assignment in persistent storage, never in an in-memory conversation state or scattered environment checks.

1. Model every agreed role explicitly, including default/basic and subscription states. For the common pattern: owner, administrator, master, subscriber, and basic user.
2. Define permissions separately from roles. Examples: `manage_roles`, `catalog_upload`, `moderate_master_requests`, `moderate_support`. Map each role to permissions in one authoritative module; user-facing button visibility is only convenience and every command/callback/message handler must repeat the server-side permission check.
3. Bootstrap exactly one owner from a configured environment variable during startup. Do not allow a general role-assignment command to create or transfer owner rights; ownership transfer needs a separate, deliberate and audited process.
4. Store role assignments in SQLite/PostgreSQL with `user_id` as the stable key, `role`, `assigned_at`, and `assigned_by`. Upsert changes and record the assigning actor.
5. Provide the owner a visible Russian role-management entry plus commands that give a copyable format, e.g. `/setrole TELEGRAM_USER_ID роль`. Reject unknown roles and unauthorized requests without changing data.
6. Use permission queries for routing: support/complaints should go to every current support moderator (owner + administrators), not a single hard-coded recipient. Keep master-request moderation as a distinct permission, even if its queue is delivered later.
7. Represent subscription discounts/benefits as a testable entitlement first. Do not claim payment, pricing, billing, or an active subscription checkout exists until those flows are separately implemented and verified.
8. When Telegram command scopes cannot be dynamically assigned per arbitrary role, keep privileged commands out of the global picker and rely on handler authorization plus visible inline actions. Public commands remain globally registered; owner-scoped commands may use a Telegram scope when available.

Test role bootstrap, each role's permissions, unauthorized assignment rejection, privileged UI visibility, and recipient expansion for moderation flows. Then run the complete suite, inspect the persisted owner row in the live database, and restart/verify the actual polling process.

### Separate moderation bots and durable review queues

When an end-user catalog bot needs staff review for master applications, support tickets, or complaints, use **durable shared queues** rather than forwarding items directly from the public bot to individual moderators.

1. Keep the public bot responsible only for collecting a request and storing it in the shared database. Store immutable request fields (sender ID, username/display name snapshot, content/file ID, status, timestamps, reviewer, outcome/reply). This prevents work from disappearing when moderators are offline or a delivery fails.
2. Give each operational function its own bot token and polling process when the user explicitly asks for separate moderation bots: e.g. one for master applications, one for support. They may share the database and role/permission module, but their Telegram update streams and commands are independent.
3. In each moderator bot, authorize every `/start`, queue-list command, callback, and free-text reply server-side through named permissions. Do not rely on the bot being private or on button visibility.
4. Make decisions atomic in the data layer: reject stale/already-reviewed items; record `reviewed_at` and `reviewed_by`; apply side effects such as assigning the `мастер` role only within the approved decision path. Notify the applicant/user only after the database decision succeeds.
5. For support, implement an explicit reply-and-close state: moderator selects a ticket, sends one reply, the ticket is atomically closed with the stored reply, and the public-bot user receives the answer. Do not leak operational errors or internal moderator details to users.
6. Provide `/requests` (or equivalent) in each moderator bot to list pending work, so restarting a process never loses the queue. A moderator bot does not need direct proactive forwarding in order to be operational.
7. Test queue creation, pending retrieval, authorization, approved/rejected/closed transitions, and user-facing formatting separately. Then perform Bot API `getMe` checks without printing tokens, and confirm every polling process remains alive.
8. Before starting any polling process, check for an existing instance using the **same token**. Telegram permits only one `getUpdates` owner per token; a `Conflict: terminated by other getUpdates request` means stop the duplicate and locate/restart the intended owner instead of treating the new process as successfully deployed.

### Handling pasted secrets

Bot tokens pasted into a chat are exposed credentials. Do not use them to deploy. Tell the user to revoke/regenerate them in BotFather, then accept replacement tokens only through a secure secret-management path. Never copy chat-pasted real tokens into `.env`, logs, tests, notes, commits, or skill references. Keep `.env` ignored and provide `.env.example` with variable names only.


Before reporting progress:

- Confirm actual filesystem structure.
- Run relevant tests and report the real result.
- Verify whether admin UI, bot, and AI integration actually exist; do not infer them from backend code.
- Verify provider authentication and image capabilities before promising AI work.
- Check that edits persist and filters query database metadata, not directory names.
- Confirm draft-to-published workflow and a re-analysis path.

## Support reference

See `references/catalog-taxonomy-and-ingestion.md` for the canonical taxonomy and import/review contract.
