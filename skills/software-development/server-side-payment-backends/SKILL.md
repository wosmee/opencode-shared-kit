---
name: server-side-payment-backends
description: Build server-side orders, webhooks, and entitlement ledgers.
version: 0.1.0
author: <USER>, Hermes Agent
license: MIT
platforms: [windows, linux, macos]
metadata:
  hermes:
    tags: [payments, webhooks, D1, Cloudflare, entitlements]
    related_skills: [mvp-product-design, test-driven-development, requesting-code-review]
---

# Server-Side Payment Backends

Use this skill when adding accounts, orders, paid credits or entitlements, external payment providers, and webhook-driven fulfillment. Keep payment creation and fulfillment behind a server-side trust boundary; this skill does not replace provider-specific legal, tax, or production-account setup.

## When to Use

- A product needs paid packages, subscriptions, credits, or AI-generation allowances.
- A provider webhook must turn a confirmed payment into durable access.
- A Cloudflare Worker + D1 backend is being introduced for an existing bot or web app.

## Prerequisites

- A server-side product catalog with authoritative amounts and fulfillment rules.
- Provider credentials stored as deployment secrets.
- A stable application identity, preferably a signed Telegram WebApp/Login identity or short-lived backend token.
- A local test runner and provider API documentation.

## Procedure

1. Define the ledger entities before routes: `users`, `orders`, `entitlements`, consumption records, and webhook events. Every order has local status, provider ID, amount, currency, and idempotency key. Completion criterion: the schema can explain the full lifecycle from pending order to consumed entitlement.
2. Create the local order before calling the provider. Send a server-owned amount, server-owned description, return URL, and provider idempotency key. Completion criterion: a failed provider call leaves an auditable failed order and never grants access.
3. Write a failing test for one vertical payment slice. Cover pending order creation and a successful webhook. Run the test and confirm it fails because the implementation is missing, not because the fixture is malformed.
4. Implement the smallest provider adapter. On a success webhook, fetch the payment server-to-server and verify status, metadata order ID, provider payment ID, exact amount, and currency against the local pending order. Completion criterion: mismatched or unconfirmed payments return without fulfillment.
5. Make fulfillment idempotent. Use a unique provider event/payment key, a paid-order guard, and one database transaction/batch for order completion plus entitlement insertion. Completion criterion: replaying the same webhook produces one entitlement.
6. Keep product resolution server-side. Do not expose an endpoint that trusts browser-supplied price, generation count, role discount, or arbitrary user ID. The public input should be only a product identifier; resolve the product catalog, price, allowance, expiry, and role discount from server-owned data. For a Telegram bot, authenticate the subject with a bot-minted short-lived signed token containing the Telegram ID and expiry, then map that ID to the internal user record before creating an order. Completion criterion: the request cannot select a price, grant, role, or another user's account.
7. Add route-boundary tests alongside adapter tests: reject a missing, malformed, expired, or invalidly signed identity token; verify that a master-role subject gets only the server-selected discounted price; verify that unknown products/users never create an order. Keep these separate from webhook idempotency tests.
8. Verify in layers: unit tests, local database migration, Worker build/dry-run, remote migration, deployment, then a provider sandbox payment and webhook replay. Treat a placeholder D1 binding, absent provider secret, or unapproved production price list as an explicit deployment blocker. Report each layer separately. Completion criterion: unverified production prerequisites are explicitly listed rather than implied to be complete.
8. Add operational documentation: secret names, migration commands, webhook URL, retry behavior, refund policy, and the next integration boundary. Completion criterion: another developer can deploy without reading chat history.

## Cloudflare D1 Shape

Use migrations, not ad-hoc production table creation. A practical minimum is `orders` with `status`, `amount_minor`, `currency`, `provider_payment_id`, `idempotency_key`, `paid_at`; `entitlements` with total/remaining units and expiry; and `webhook_events` with a unique `(provider, provider_event_id)` constraint. Keep generation jobs separate from entitlement accounting so a failed generation can refund one consumption without rewriting payment history.

## Telegram Web App Accounts, Favorites, and Collections

When a public catalog is opened from a Telegram bot, keep browsing public but make persistent personal data server-side. Validate raw `Telegram.WebApp.initData` in the Worker with Telegram's Web App HMAC algorithm, using the bot token held only as a Worker secret. Never accept a browser-supplied Telegram ID. After verification, upsert the internal `users` row by Telegram ID and scope every query to that internal ID.

Use a separate migration for `favorites(user_id, design_id, created_at, PRIMARY KEY(user_id, design_id))`, `collections(id, user_id, name, created_at)`, and `collection_designs(collection_id, design_id, PRIMARY KEY(collection_id, design_id))`. Confirm that a collection belongs to the caller before adding a design.

For a Pages frontend calling a Worker on another origin, handle `OPTIONS` and restrict CORS to the known Pages origin. Send `initData` in a custom header, not a URL parameter. Keep a local-only fallback for unauthenticated catalog browsing, but label it as unsynchronized. Telegram delivers `initData` only when the page is opened through `InlineKeyboardButton(web_app=WebAppInfo(url=...))`; load `telegram-web-app.js` before the application script.

## YooKassa Pattern

Create payments with Basic authentication using the shop secret server-side and an `Idempotence-Key`. Store the local order ID in provider metadata. For `payment.succeeded`, retrieve `/v3/payments/{id}`, require `status=succeeded`, compare metadata and amount, then fulfill. Do not treat the webhook body alone as proof of payment. A duplicate delivery should return success after observing the already-paid order.

## <PAYMENT_PROVIDER> Pattern

Use this for Russian card/SBP checkout via a hosted <PAYMENT_PROVIDER> page. The Worker creates a local pending order first, resolves the server-owned RUB price, and returns a <PAYMENT_PROVIDER> payment URL signed with the first merchant password. Pass the local order number as `InvId`; do not accept an amount or order ID selected by the browser.

Configure `ResultURL` to a public Worker route. On a successful server callback, verify the signature with the second merchant password using the received `OutSum` and `InvId` (and ordered `Shp_*` parameters when used). Load the local pending order, compare the received amount to its authoritative amount, atomically mark it paid and grant the entitlement, then reply with plain text `OK<InvId>`. Make this idempotent so <PAYMENT_PROVIDER> retries cannot grant twice. `SuccessURL` and `FailURL` are customer redirects only; never grant access from them.

Before applying for activation, publish visible pages on the connected resource containing seller contacts; a specific description of the digital service and each RUB price; seller details (for a self-employed seller: full name, INN, and NPD status); and the service, cancellation, and refund terms. For digital AI output, state that there is no physical item or delivery, state when access is credited, and distinguish a failed generation (restore its allowance) from a payment refund. Store both passwords only as deployment secrets, never in Pages assets.

## YooKassa checkout troubleshooting

If the customer reaches hosted YooKassa checkout but a bank app does not open, inspect the provider payment before changing Worker code. Server-side retrieve `GET /v3/payments/{provider_payment_id}` and record only non-sensitive fields: `status`, `paid`, `payment_method.type`, `payment_method.status`, `confirmation.type`, and `cancellation_details`. A `pending` payment with `paid: false` and inactive payment method has not completed and must not grant access; this isolates bank-app/WebView handoff from webhook and entitlement logic.

## YooKassa for self-employed digital services

When integrating YooKassa for an NPD/self-employed seller, use the hosted redirect checkout and the server-side verification sequence described in `references/yookassa-self-employed-cloudflare.md`. Treat fiscal receipts as an account-type decision: YooKassa's self-employed material says the seller must provide receipts, while the API receipt documentation describes "Receipts from YooKassa" for companies and individual entrepreneurs. Obtain written confirmation for the specific account before enabling that option or coding receipt payloads. Do not present EDI/UPD as a payment prerequisite.

### Telegram Mini App Return Behavior

For iOS bank and SBP flows, a Telegram WebView may not hand off reliably to the bank app. Use `Telegram.WebApp.openLink(paymentUrl, { try_instant_view: false })` to open the YooKassa hosted checkout externally. Treat Safari/browser return as a supported terminal state: iOS will not reliably reopen the originating Mini App automatically. The configured `return_url` must render an explicit success/pending message that tells the buyer to return to Telegram. In the Mini App, provide an authenticated account screen (`GET /me/account` or equivalent) showing active entitlements and paid-order history; this becomes the authoritative confirmation after the buyer returns.

Do not treat the browser return URL as proof of payment. Only the verified provider webhook may grant access; the return UI may state payment success only after it reads the server-side entitlement/order state for the authenticated user.

See `references/yookassa-self-employed-cloudflare.md` for NPD receipt and hosted-checkout requirements, and `references/yookassa-checkout-troubleshooting.md` for bank-app handoff diagnosis.

## Verification

For Node Workers, run `npm test` and `npx wrangler deploy --dry-run`. For D1, run the migration listing/apply command in the intended local or remote mode. Never call a dry-run a deploy, and never call unit tests a live payment verification. If a project is not a Git repository, skip diff-based review but still run the project tests/build and record that limitation.

## Pitfalls

- Accepting a client-supplied amount or generation count.
- Granting access before server-to-server payment retrieval.
- Updating the order and entitlement in separate non-atomic operations.
- Using a random webhook event key, which defeats replay protection.
- Treating a configured Worker binding as proof that the remote database exists.
- Exposing raw `userId` in a public payment endpoint.
- Claiming production readiness when credentials, remote migrations, sandbox payments, or webhook delivery were not tested.
- Giving a merchant a `ResultURL` before that deployed Worker route has been implemented and tested. A Pages catalog root is never a payment callback endpoint.

## Support Material

See `references/server-side-billing-cloudflare.md` for the reusable D1 entity checklist, YooKassa verification sequence, and deployment evidence table. See `references/<PAYMENT_PROVIDER>-cloudflare.md` for the <PAYMENT_PROVIDER> Worker callback lifecycle, provider secret layout, and activation-page requirements. See `references/repeat-purchase-pending-orders.md` for the regression matrix and pending-order reuse pattern for repeat purchases.
