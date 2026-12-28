# D1/SQLite At-Least-Once Payment Webhook Pattern

## Atomic batch shape

Use one ordered D1 batch:

```js
const result = await db.batch([
  db.prepare("INSERT OR IGNORE INTO webhook_events (id, provider, event_type, payload_json) VALUES (?, ?, ?, ?)")
    .bind(eventId, provider, eventType, payload),
  db.prepare("UPDATE orders SET status='paid', paid_at=datetime('now') WHERE id=? AND status='pending' AND changes()=1")
    .bind(orderId),
  db.prepare("INSERT INTO entitlements (...) SELECT ... WHERE changes()=1")
    .bind(...),
  db.prepare("INSERT OR IGNORE INTO payment_receipts (...) SELECT ... WHERE changes()=1")
    .bind(...),
  db.prepare("INSERT INTO analytics_events (...) SELECT ... WHERE changes()=1")
    .bind(...),
]);

if (!result[0]?.meta?.changes) return okDuplicate();
```

The first statement claims the provider event. Every following statement is conditional on the immediately preceding successful write. This preserves the all-or-nothing fulfillment path and makes a duplicate event a no-op.

## Rate-limit behavior

Before provider verification, a capacity limit that blocks handling must return `503` or another provider-recognized retryable `5xx`. A `200` tells the provider delivery succeeded and can leave the customer unpaid indefinitely.

## Regression proof

Test all of these:

1. Exhausted webhook rate limit returns retryable `503`, and provider API is not called.
2. A valid event transitions the order once and creates one entitlement.
3. An event ID already present does not throw a uniqueness error and has no dependent writes.
4. Amount, currency, payment ID, metadata order ID, and state mismatches do not fulfill.
5. Operator notification follows durable fulfillment and does not affect its idempotency.

Inspect SQL, not only mock call counts: many lightweight D1 mocks do not model SQLite `changes()` semantics or ordered batch execution accurately.
