---
name: ai-image-editing-workflows
description: "Use when editing photos with generative AI."
version: 1.0.0
---

# AI Image Editing Workflows

Use this skill whenever a user asks to alter an existing photo with generative AI: changing clothing, adding/removing objects, replacing a background, restyling, or compositing while preserving people, pose, face, or selected body parts.

## Core Rule

Treat a request to change a photo as an **AI image-editing task**, not a request for a manual montage, whenever an image-generation backend is available. Do not claim that only montage is possible before checking the configured `image_gen` tool and its active model.

Use the source image as the edit input and make preservation constraints explicit: "Preserve the person's identity, face, pose, hands, lighting, and framing; change only the outfit to ..."

## Hermes Built-In Path

Hermes provides the `image_gen` toolset and its `image_generate` tool for both text-to-image and image-to-image edits.

1. Confirm the attached/source image is available in the current conversation.
2. Check that `image_gen` is enabled and an image provider is configured.
3. Call `image_generate` with the source image and a concrete natural-language edit instruction.
4. Return the generated image to the messaging platform as native media.
5. State clearly if generation cannot run because credentials are not configured; do not substitute a manual montage as if it were equivalent.

For FAL.ai, use edit-capable models. `fal-ai/gpt-image-2` is the preferred quality choice for faithful photo edits. `fal-ai/flux-2-pro` is a lower-cost/faster alternative. Do not select text-to-image-only models for an edit.

## Provider Setup

FAL direct access:

- Store the credential as `FAL_KEY` in the active Hermes profile's `.env` file. Never put credentials in `config.yaml` or request that users paste a key into a chat.
- Select the backend and model through `hermes tools` -> `Image Generation`; the selection persists under `image_gen` in `config.yaml`.
- Restart the relevant messaging gateway after adding a credential or changing its environment.

Example persisted configuration:

```yaml
image_gen:
  model: fal-ai/gpt-image-2
  use_gateway: false
```

## Prompt Construction

Write edit prompts with four parts:

1. **Scope**: exactly what changes.
2. **Preservation**: face/identity, body/limbs, pose, camera angle, framing, lighting, and requested regions.
3. **Style**: photorealistic unless another style is requested.
4. **Exclusions**: do not distort anatomy, replace the subject, or add unrelated objects.

Avoid promising exact identity preservation. Ask a focused follow-up only when the edit target is genuinely unclear.

## Conversation-Specific Defaults

See `references/hermes-n.md` for standing rules for the Telegram chat "Гермес (Н)".

## Pitfalls

- Do not say an image generator is unavailable without checking the active tool/backend configuration.
- Do not use a text-to-image-only model for an attached-photo edit.
- Do not ask for permission to use scripts or tools when the conversation already grants operational permission.
- Do not say a file from another chat is visible unless it is actually present in the current session or delivered through an accessible platform attachment.
