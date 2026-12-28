# Catalog Taxonomy and Ingestion Contract

## Input contract

- Ingestion may use the agreed hint structure `photos/<форма>/<длина>/<фото>`.
- Typical Russian shape folders can include `миндаль`, `квадрат`, `мягкий квадрат`, `овал`, `круг`, `stiletto`, `балерина`, `острые`, `острый квадрат`, and `неизвестно`; length folders can be `короткие`, `средние`, `длинные`, or `неизвестно`.
- Do not require semantic subfolders for decor, style, technique, or design subtypes. Filename is opaque metadata.
- Retain folder hints separately from AI-derived values; compare them and flag disagreement for review.

## AI output contract

AI returns structured JSON, not prose-only output:

```json
{
  "title_ru": "...",
  "description_ru": "...",
  "shape": "...",
  "length": "...",
  "colors": [],
  "style": [],
  "technique": [],
  "decor": [],
  "design_types": [],
  "uncertain_fields": [],
  "confidence": 0.0
}
```

Decor is open-ended in the first version: AI describes visible decorative elements in Russian rather than selecting from a user-supplied fixed list. Preserve original wording when later normalizing synonyms.

## Review contract

1. Import record as `черновик` / `нужна проверка`.
2. Display image and all proposed fields in an editable form/table.
3. Allow editing title, description, every tag group, source/provenance, and publication status.
4. Save edits without re-running AI.
5. Offer explicit `Переанализировать фото`, which creates a new proposal and must not silently overwrite manual edits.
6. Publish individually or in a reviewed batch.

## Taxonomy rule

Some concepts legitimately overlap. For example, French may be both a technique and a recognizable design type; it can also be exposed through a user-facing style filter if that is how users search. Preserve multiple useful relationships and normalize aliases rather than forcing a single classification.

## Cost rule

Analyze each unchanged image once and persist the result. Re-run only on explicit request or when the image hash changes. Interactive image generation is separate from ingestion analysis and needs its own rate limit/quota.

## Provider and secret rule

A standalone app cannot silently inherit the current Hermes chat's internal token. Use a server-side API credential and verify the endpoint supports vision and, separately, image generation. Never put credentials in client-side code. If a bot token is exposed in chat or another untrusted channel, revoke/rotate it immediately; do not use it. Use a local ignored `.env` and commit only `.env.example` with placeholders.
