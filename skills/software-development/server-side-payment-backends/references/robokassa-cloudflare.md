# <PAYMENT_PROVIDER> + Cloudflare Worker

Use for Russian card/SBP checkout where <PAYMENT_PROVIDER> redirects the buyer but confirms payment server-to-server.

## Core flows

- Create a local pending order first. Resolve product, RUB amount, access duration, and user from server-owned data.
- Generate the <PAYMENT_PROVIDER> payment URL server-side. The browser receives only that URL, never either merchant password.
- Sign the outbound payment parameters with password #1. For the configured SHA-256 mode, hash the canonical <PAYMENT_PROVIDER> parameter string specified in the current provider documentation.
- <PAYMENT_PROVIDER> sends a successful-payment notification to `ResultURL`. Verify its signature with password #2 using the received `OutSum`, `InvId`, and any `Shp_*` values in the required order.
- Compare the received order ID and exact decimal amount with the local pending order. Atomically record the payment event, mark the order paid, and create the entitlement. Reply exactly `OK<InvId>` only after successful idempotent processing.
- `SuccessURL` and `FailURL` are buyer redirects only. They must never grant access or be trusted as proof of payment.

## Deployment order

1. Add provider adapter and route-boundary tests.
2. Deploy the Worker and verify the public `ResultURL` route returns the correct acknowledgement for a valid test callback and rejects bad signatures.
3. Only then enter the deployed `ResultURL`, `SuccessURL`, and `FailURL` in the <PAYMENT_PROVIDER> dashboard and make a test payment.

Do not tell a merchant to configure a callback URL that is not deployed and verified. A main static Pages URL is not a `ResultURL`; callbacks belong on the Worker.

## Secrets and configuration

Use distinct Worker secrets for test and production passwords, for example `<PAYMENT_PROVIDER>_TEST_PASSWORD_1`, `<PAYMENT_PROVIDER>_TEST_PASSWORD_2`, `<PAYMENT_PROVIDER>_PASSWORD_1`, and `<PAYMENT_PROVIDER>_PASSWORD_2`. Keep the configured hash algorithm in an explicit non-secret environment variable such as `<PAYMENT_PROVIDER>_HASH_ALGORITHM=SHA-256`; do not hard-code an assumption when a merchant dashboard can be configured differently.

For a self-employed seller offering digital services, publish public pages before activation that cover: seller name and NPD status/INN, contacts, a concrete description of the digital service, published RUB tariff information before checkout, no physical delivery, and a refund/support procedure. The final legal text requires seller review; do not present it as legal advice.

## Source

<PAYMENT_PROVIDER> documentation: `https://docs.<PAYMENT_PROVIDER>.ru/ru/notifications-and-redirects` (ResultURL verifies a checksum and responds `OK<InvId>`). Re-check the live provider documentation for the exact canonical signature format before implementation.
