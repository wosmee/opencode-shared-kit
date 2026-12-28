---
name: mvp-product-design
description: Use when scoping an MVP and its initial data model.
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [windows, linux, macos]
metadata:
  hermes:
    tags: [product, MVP, database, scoping, Russian-language UX]
    related_skills: [software-development:plan, note-taking:obsidian]
---

# MVP Product Design

Use this skill when shaping an early product idea, deciding what belongs in the first release, or designing the initial catalog/database behind filters and AI features.

## Core workflow

1. Restate the product in one sentence: user, problem, and primary action.
2. Lock the MVP boundary. Record mandatory features and explicit exclusions separately; never reintroduce excluded features unless asked.
3. Choose the simplest viable architecture. For an early catalog with modest traffic, prefer SQLite and a file-backed image store. Recommend PostgreSQL or object storage only when scale, concurrency, or deployment requires it.
4. Design the data model around user actions. Add only fields needed for display, filtering, provenance, moderation, and the next mandatory feature.
5. Use controlled vocabularies for filters. Define canonical Russian values for shape, length, style, color, decor, and technique; avoid free-text synonyms.
6. Separate metadata from binary assets. Store image paths/URLs and provenance in the database; store image files in a filesystem or object storage.
7. Require source/provenance fields and manual review of AI-suggested tags. For a multi-contributor product, retain draft/moderation status; for an explicitly owner-operated local catalog, imports may publish immediately and editing is sufficient. Do not add a review queue when the owner has explicitly ruled moderation out.
8. Design AI as a product feature: capture references, parameters, mode, outputs, model metadata, and regeneration actions. Prefer novel combinations over unlicensed one-to-one copying.
9. When an Obsidian vault is connected, update the project note with scope, schema, decisions, and risks.
10. End with a concrete artifact: migration, seed-data template, admin form, or prototype.

## Scope discipline

Keep all user-visible labels and AI responses in the requested language. Internal field names may remain English, but Russian products should use Russian labels and canonical tag values. Explicitly removed features belong in an out-of-scope section, not in active suggestions.

## MVP catalog schema

A minimal `designs` entity commonly needs `id`, `title`, `description`, `image_url`, canonical filters (`shape`, `length`, `style`, colors, decor, technique), `source_url`, `source_type`, `status`, and timestamps. Start with scalar or JSON/list fields for a low-volume prototype. Normalize lookup values only when catalog size justifies the complexity.

## Content sources

Do not propose bulk scraping or copying third-party images as the default. Explain copyright and platform-rule risk. Prefer owned images, explicit permission/licensed images, or link-only cards where storage is not allowed. Verify current official API terms before recommending automation. Keep `source_url` and `source_type` from day one.

## AI integration

The catalog can provide style metadata or retrieval context, but generated output is not guaranteed to be faithful or physically possible. Label AI-generated images, retain generation records, and manually review AI-generated catalog metadata.

For large imports, never require manual entry for every image. Support a batch workflow: upload a folder/archive, run vision analysis once per image, produce Russian title/description/tags, show an editable review table, then publish approved rows in one action. Cache the AI result in the database so opening the catalog or running filters does not spend tokens again. Keep a clear “re-analyze” action for an individual image.

When a generated card is wrong, the admin must be able to edit title, description, every canonical tag, source/provenance, and publication status before publishing. AI suggestions are drafts, not authoritative metadata.

For Telegram-based owner-operated catalog MVPs, make the batch flow explicit: owner-only entry point → send up to a stated batch limit as individual photos or albums → persist each original to the managed file store → run vision analysis once → store the result/hash → report per-photo outcome → explicit finish/cancel. Test the real message boundary with Telegram file-download and photo-send mocks; a caption-only edit cannot replace an existing Telegram photo. Keep the owner ID server-side and reject upload attempts from other users.

For image generation, do not infer capability from `/models` metadata alone. Verify the exact configured model and endpoint with a small real request before implementing the UI, without exposing the key. Some OpenAI-compatible gateways advertise an image model but reject `images.edit` or reject `n=3`; use the endpoint/model combination that the provider actually accepts. If batched generation is rejected, make three `n=1` requests with explicit variation instructions. For moodboards, use a two-stage pipeline: vision model summarizes high-level palette, mood, texture, and techniques from 1–6 references; image model generates original concepts from that summary rather than directly copying references. Save generated files locally, label them as AI concepts, and add a provider-backed integration test plus a real smoke test before claiming the feature is complete.

User workflow preference: when the user asks to “fix everything” or says buttons/features do not work, do not stop at unit tests. Reproduce the exact Telegram message boundary, restart the single live bot process, and verify the live API/provider path before reporting completion. Keep the final report concise and distinguish tested artifacts from unverified assumptions.

## External provider boundary

An application outside Hermes is a separate client. It cannot automatically reuse the current chat's internal token or a ChatGPT subscription. If using the same Nous/Portal provider, configure a dedicated API credential or supported authentication for the application, keep it server-side, and verify that the selected model supports both image understanding and image generation. Do not put the key in frontend code. Confirm provider, auth state, endpoint, model capabilities, and quota before implementing integration; do not claim the app is connected merely because Hermes itself is configured.

### Owner-friendly cloud setup

When a non-technical owner asks to connect a managed backend such as Supabase, do not lead with API tokens, regions, or architecture jargon. First state in one short sentence what the service will do for the product, then open the provider dashboard and ask only for the concrete login/authorization action needed. After login, inspect whether a suitable existing project exists before creating one. Keep secrets server-side, and before any data migration distinguish the current authoritative stores, a staged sync period, and the explicit cutover/rollback point.

### Separate web and Telegram payment surfaces

When a product has both a website and a Telegram bot, model their access and billing as separate surfaces from the beginning. Digital goods and services sold inside Telegram bots or Mini Apps must use Telegram Stars; do not add a bot link, button, deep link, or fulfillment path intended to route those in-Telegram purchases to an external provider. A standalone website may use its own payment provider where lawful, but it needs its own account identity, server-side order ledger, provider webhook verification, refund/support policy, and secret management. Do not put merchant API credentials, payment creation code, or fulfillment authority in a static browser build.

A low-risk first web release is a static public catalog: generate deployable HTML/JSON/images from the owned database, copy only public assets, apply restrictive platform headers, and verify the actual build output before deployment. Add authenticated generation and external payments only after the server-side trust boundary is deployed.

## Multiple public catalog sections

When an existing model already distinguishes public content kinds, generate one deployable dataset per kind instead of merging records and browser-filtering only. Keep one shared card, filter, and detail workflow; carry an explicit `catalogKind` in each record; and reset filters plus selected-card state when tabs change. A moderated gallery of contributor work is not a directory of bookable specialists: names, cities, prices, contacts, availability, booking, and public consent require a separate profile entity before being promised in product copy.

## Pitfalls

- Building social features before validating search and generation.
- Mixing Russian synonyms and English labels in filters.
- Storing image binaries directly in SQLite without a reason.
- Treating AI tags as authoritative without review.
- Omitting provenance because an image is “just inspiration.”
- Designing filters from implementation convenience instead of real queries.
- Listing excluded features in “what to add” sections.

## Support material

See `references/catalog-schema-example.md` for a reusable Russian catalog schema and seed-card example.
