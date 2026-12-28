---
name: payment-webhook-reliability
description: Use for payment webhooks. Ensure retries and idempotency.
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [windows, macos, linux]
metadata:
  hermes:
    tags: [payments, webhooks, idempotency, retries, sqlite, d1]
    related_skills: [test-driven-development, systematic-debugging]
---

# Payment Webhook Reliability

## When to Use

Use for payment-provider callbacks that verify payments, transition orders, grant access, create receipts, or notify operators. This applies to YooKassa, <PAYMENT_PROVIDER>, Stripe, and other at-least-once delivery systems.

## Core Contract

A provider webhook is delivered at least once. Make outcomes explicit:

- transient capacity or infrastructure pressure produces a retryable `5xx`, not a successful `2xx` acknowledgement;
- malformed or permanently invalid input produces a non-retryable client/domain response;
- a valid first event fulfills the order exactly once;
- a duplicate event returns a successful no-op without a uniqueness error or repeated side effects.

## Workflow

1. Read the complete handler, order schema, event schema, fulfillment code, and existing tests. Trace the provider event ID through verification, lookup, order transition, entitlement, receipt, analytics, and notifications.
2. Build a focused regression loop for each reported symptom. Run the test before the fix and verify the failure is caused by missing behavior.
3. Verify the payment server-side: payment ID, successful state, metadata/order identity, amount, currency, and current order status. Never fulfill from an unverified callback body.
4. If a rate limit is exhausted before processing, return a retryable `503`-class response so the provider retries. Do not return `200` merely to suppress a flood when delivery may still be required.
5. Claim the provider event idempotently using a unique provider/event key, typically `INSERT OR IGNORE`. Prefer one transaction or database batch for event claiming and dependent fulfillment.
6. Gate dependent statements on the event claim succeeding. With SQLite/D1, use ordered `changes()=1` conditions or an equivalent transaction result. A duplicate must not create a second entitlement, receipt, analytics record, or operator notification.
7. Keep external notifications after the durable fulfillment transaction. Notification failure must not roll back or duplicate the paid entitlement.
8. Add tests for rate-limit `503`, first fulfillment, repeated callback, ignored duplicate event, amount/metadata mismatch, and notification failure. A sequential test is not proof of race safety: inspect the transaction/batch SQL and, where feasible, test concurrent delivery against a real SQLite/D1-compatible database.
9. Run focused tests, the complete provider/Worker suite, syntax checks, and deployment dry-run. Deploy the API Worker only after tests pass; verify the deployed version through the provider CLI/API.
10. Report automated tests, deployed version, live endpoint checks, and deliberately unperformed payment side effects separately. Never claim a real payment callback was tested when it was intentionally avoided.

## Common Pitfalls

- Returning `200` on rate-limit rejection silently discards a payment notification.
- Catching a unique-constraint error after fulfillment has started is weaker than making the event claim idempotent before dependent writes.
- Checking `order.status` in application code alone is vulnerable to concurrent deliveries; use a database-enforced event/order transition.
- Committing the event insert separately can mark an event received before entitlement fulfillment succeeds.
- `INSERT OR IGNORE` without gating dependent statements can still grant access on a duplicate.
- Sending operator notifications inside the fulfillment transaction makes retry and rollback behavior unpredictable.

## Supporting Reference

See `references/d1-at-least-once-webhook.md` for the D1/SQLite pattern and verification checklist.

## Verification Checklist

- [ ] Provider response is retryable for transient rate-limit pressure.
- [ ] Provider event identity is unique and claimed atomically.
- [ ] Order transition and entitlement grant are conditional on the claim.
- [ ] Duplicate delivery is a `2xx` no-op.
- [ ] Receipt, analytics, and operator notification cannot duplicate.
- [ ] Focused regression tests fail before the fix and pass after it.
- [ ] Full suite, syntax check, dry-run, and deployment verification pass.
- [ ] Live/payment limitations are reported honestly.
