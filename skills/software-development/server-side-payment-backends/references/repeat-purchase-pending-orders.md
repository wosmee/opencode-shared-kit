# Repeat-purchase and pending-order regression patterns

## Business rule

A completed purchase must not prevent a later purchase of the same package or subscription unless the product explicitly has a separate business restriction. The duplicate guard applies only to an equivalent **unfinished** order.

Use this distinction in every provider adapter:

- same user + same product + same provider + `status='pending'` → reuse the existing checkout;
- same user + same product + previous order `paid` → create a new order;
- same user + same product + previous order `cancelled`/failed → create a new order;
- paid webhook replay → return success without a second entitlement.

## Provider implementation pattern

For providers with hosted checkouts, perform the pending lookup before generating a new local order or calling the provider. Return enough data to reconstruct or reuse the checkout (`order_id`, provider invoice/payment ID, and URL when stored). The lookup must include the effective product identity and provider; do not accidentally reuse a different role-priced product or a checkout from another provider.

For <PAYMENT_PROVIDER>, a pending order can reconstruct the URL from the stored `provider_payment_id`/`InvId`, the server-owned current amount, local `order_id` in `Shp_order`, and a fresh signature using password 1. For YooKassa, store and return the hosted `checkout_url`; do not call YooKassa again for a repeated tap.

## Database and concurrency

Application lookup improves UX but is not sufficient by itself under concurrent requests. Add a database uniqueness guard for one pending checkout per user/product/provider (partial unique index where supported), and handle a uniqueness conflict by re-reading and returning the winner. Keep paid orders unrestricted so repeat purchases remain possible.

Test both sequential repeated taps and concurrent creation attempts. The assertion should be on exactly one pending order and one provider checkout call, not merely on a successful HTTP response.

## TDD regression sequence

1. Add a focused test for package repeat purchase and one for subscription repeat purchase where relevant.
2. Add a test proving a completed prior purchase can create a new order.
3. Add a test proving a repeated pending request returns the same order and does not call the provider twice.
4. Run the focused test before implementation and record the expected RED failure.
5. Implement only the provider-specific pending reuse path.
6. Run provider tests, webhook replay/idempotency tests, and the full Worker suite.
7. Run syntax checks and Worker dry-run. Apply remote migrations only after verifying the migration status.

## Evidence requirements

Report separately: root cause, changed components, RED result, GREEN result, full test result, migration result, deploy/version ID, and live endpoint checks. Do not claim a live payment was tested when only unit tests, dry-run, or public HTTP checks were performed.

## Project-specific detail

See `references/repeat-purchase-pending-orders.md` for the <PROJECT> <PAYMENT_PROVIDER>/YooKassa reproduction matrix, SQL predicates, and the exact verification commands used in a validated session.
