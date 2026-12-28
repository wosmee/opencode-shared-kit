# Server-Side Billing Reference

## D1 minimum

- `users`: stable internal ID, Telegram ID or email, role, timestamps.
- `orders`: local ID, authenticated user, product type/name, amount in minor units, currency, pending/paid/failed/cancelled status, provider payment ID, idempotency key, paid timestamp.
- `entitlements`: user, order, package/subscription/manual source, total and remaining generations, expiry.
- `generations`: one consumption/job record per generation, status and output metadata.
- `webhook_events`: provider, stable provider event/payment ID, event type, raw payload, unique constraint.

## YooKassa verification sequence

1. Receive only the relevant `payment.succeeded` event.
2. Retrieve the payment from YooKassa using the server-side shop secret.
3. Require `status=succeeded`.
4. Read the local order ID from provider metadata and load the local order.
5. Require local order status `pending` and matching provider payment ID.
6. Compare exact amount and currency with the local order.
7. In one transaction/batch, record the webhook, mark the order paid, and insert the entitlement.
8. Return a successful response for an already-paid order so retries stop.

The webhook body is a notification, not standalone proof of payment. Provider API retrieval is mandatory before fulfillment.

## Evidence table

| Layer | Command or proof | What it establishes |
|---|---|---|
| Unit | `npm test` | payment and replay behavior |
| Worker | `npx wrangler deploy --dry-run` | bundle and bindings are valid |
| D1 local | `npx wrangler d1 migrations list <name> --local` | migrations are recognized |
| D1 remote | `npx wrangler d1 migrations apply <name> --remote` | remote schema applied |
| Deploy | `npx wrangler deploy` | Worker is published |
| Provider sandbox | create payment + receive/replay webhook | live external path works |

Keep missing layers visible in the final report; a dry-run does not prove deployment, and unit tests do not prove provider delivery.
