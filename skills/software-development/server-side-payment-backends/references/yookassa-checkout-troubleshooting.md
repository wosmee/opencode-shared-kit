# YooKassa Hosted Checkout Troubleshooting

## Symptom
A user reports that the bank application does not open after selecting SBP or another external payment method.

## Evidence-first check
Retrieve the payment server-to-server with the shop credentials:

```text
GET https://api.yookassa.ru/v3/payments/{payment_id}
Authorization: Basic base64(shop_id:secret_key)
```

Never print the secret or full payment object. Record only:

- `status`
- `paid`
- `payment_method.type`
- `payment_method.status`
- `confirmation.type`
- `cancellation_details`

Interpretation:

- `status=pending`, `paid=false`, and `payment_method.status=inactive`: the customer did not complete bank confirmation. This is not evidence of a Worker fulfillment bug.
- `status=succeeded`, `paid=true`: inspect webhook delivery and D1 fulfillment.
- `status=canceled`: inspect `cancellation_details`; do not grant access.

## User workaround

Telegram WebView may not hand an SBP redirect to the installed bank app. Ask the user to:

1. Open the payment link in an external browser using Telegram's menu.
2. Retry SBP there.
3. If the bank app still does not launch, scan the displayed SBP QR code from the bank app.
4. Alternatively choose card payment on the YooKassa hosted page.

Unpaid pending orders can remain pending; they do not grant entitlements. Do not delete or mark them paid manually. A later successful payment creates/uses a separate payment record and the webhook remains the source of fulfillment.
