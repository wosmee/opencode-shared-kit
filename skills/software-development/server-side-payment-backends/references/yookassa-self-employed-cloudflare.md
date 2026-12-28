# YooKassa for a Self-Employed Cloudflare Worker

Official YooKassa research captured 2026-08-20 for a Russian digital-service checkout.

## Hosted checkout flow

1. The Worker creates the local pending order first.
2. It calls `POST https://api.yookassa.ru/v3/payments` with HTTP Basic Auth (`shopId:secretKey`), an `Idempotence-Key`, `capture: true`, `confirmation.type: "redirect"`, a server-owned `return_url`, and local `order_id` in `metadata`.
3. Return only YooKassa's `confirmation.confirmation_url` to the browser.
4. In the YooKassa dashboard configure `payment.succeeded`, `payment.canceled`, and, when refunds exist, `refund.succeeded` to an HTTPS Worker route. YooKassa requires port 443 or 8443.
5. For `payment.succeeded`, retrieve `GET /v3/payments/{id}` server-to-server. Require `status: "succeeded"`, matching local order metadata, exact amount/currency, and a pending local order before an atomic entitlement grant. Return HTTP 200 for duplicate deliveries after observing the already-paid order.

Recommended Worker secrets: `YOOKASSA_SHOP_ID`, `YOOKASSA_SECRET_KEY`. Never expose either to Pages/WebApp assets.

## NPD fiscal-receipt decision

YooKassa markets payment acceptance to self-employed people, while its API documentation for "Receipts from YooKassa" says the option is for companies and individual entrepreneurs. Its self-employed FAQ says the seller must provide a receipt, for example using "My Tax". Do not infer that the 54-FZ receipt option is activated or applicable to an NPD account.

Before implementing `receipt` payloads or enabling "Receipts from YooKassa", obtain a written confirmation from YooKassa support for the specific NPD account:

```text
I am self-employed under NPD and sell digital access to an AI generation service.
Can I use "Receipts from YooKassa" for fiscalization, or must receipts be issued through "My Tax"?
If "My Tax" is required, does YooKassa provide an integration or recommended automatic data-transfer procedure for payments?
```

If YooKassa confirms its receipt option, collect an email before checkout. Receipt data is included at payment creation; it must include a customer email, item details, and total matching the payment. Full refunds reuse the original receipt data automatically; partial refunds need receipt data.

## Testing order

Use a separate YooKassa test shop with its own credentials. Configure a test webhook URL, exercise a successful card payment and a cancellation, confirm delivery and idempotent fulfillment, and then perform one real low-value payment only after production credentials and fiscalization setup are confirmed.

## Official sources

- https://yookassa.ru/developers/payment-acceptance/getting-started/quick-start
- https://yookassa.ru/developers/using-api/webhooks
- https://yookassa.ru/platezhi-dlya-samozanyatyh/
- https://yookassa.ru/developers/payment-acceptance/receipts/54fz/yoomoney/basics
- https://yookassa.ru/developers/payment-acceptance/receipts/54fz/yoomoney/payments
