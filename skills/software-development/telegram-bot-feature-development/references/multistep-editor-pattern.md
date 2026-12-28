# Multi-step Telegram editor pattern

Use this recipe for a record editor where each Telegram text message changes exactly one field.

## State contract

```python
context.user_data["card_edit_field"] = {"design_id": design_id, "step": step}
```

The ordered field tuple should contain `(storage_key, user_label, prompt)`. Navigation callbacks carry `design_id` and `step`; input callbacks set the state; the text-message handler consumes and removes it before validating input.

## Callback ordering

Handle specific prefixes before generic ones:

```text
card:editfield:<id>:<step>
card:editnext:<id>:<step>
card:editdone:<id>
card:editcancel:<id>
card:edit:<id>
```

Otherwise a generic `startswith("card:edit:")` branch can accidentally intercept or obscure a more specific edit flow.

## Data handling

- Scalar: strip whitespace; reject empty required values.
- List: split on commas, strip each item, drop empty items.
- Empty optional list: accept `нет`, `—`, or `-`.
- Pass the result to the existing catalog update method so aliases and canonical values are normalized centrally.
- Supply `editor_id` and a reason containing the field label so `metadata_audit` captures the change.

## Regression checklist

- Keyboard exposes the first field, step navigation, completion, and cancellation callbacks.
- Parser handles scalar, comma-separated list, and empty marker.
- Permission and record existence are checked on every callback.
- After save, the record is reloaded and the updated step is rendered.
- Focused tests fail before implementation and pass afterward.
- Full suite and syntax compilation pass.
- Bot supervisor is restarted and all expected child modules are visible.
- Manual Telegram verification remains separate from automated tests.
