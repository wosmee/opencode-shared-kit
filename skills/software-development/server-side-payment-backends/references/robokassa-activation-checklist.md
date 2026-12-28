# <PAYMENT_PROVIDER> Activation Checklist

Use for a Russian digital-service site before requesting shop activation.

## Public resource requirements

Publish, in the same resource submitted to <PAYMENT_PROVIDER>:

- seller contacts;
- clear description of the service and concrete RUB prices;
- seller details: full name, INN, and self-employed/NPD status when there is no IP;
- service delivery/access conditions;
- cancellation and refund procedure;
- a clear statement that a digital AI service has no physical product or delivery.

For <PROJECT>, describe the service as access to creating original AI manicure concepts. State the number of concepts per generation, package/subscription validity, when the entitlement is credited, and what happens when generation fails.

## <PAYMENT_PROVIDER> callback facts

From the official documentation page `https://docs.<PAYMENT_PROVIDER>.ru/ru/notifications-and-redirects`:

- `ResultURL` receives the automatic successful-payment notification.
- The merchant must verify the received control signature.
- On a valid notification, the endpoint must respond with plain text `OK<InvId>` such as `OK5`.
- Signature without custom parameters: `OutSum:InvId:Password#2`.
- With custom parameters: `OutSum:InvId:Password#2:[Shp_*]`.
- If IP filtering is used, the docs list <PAYMENT_PROVIDER> IP `185.59.216.65`; do not rely on this alone if the provider documentation changes.

`SuccessURL` and `FailURL` are browser redirects and are not proof of payment. Fulfillment belongs only in the verified, idempotent `ResultURL` handler.

## Document adaptation warning

A generic marketplace offer for physical goods is not suitable: remove delivery, packaging, ownership transfer, and physical-goods exchange language. Replace it with digital-service access, AI-output limitations, exact tariff references, and a concrete refund process. This is an implementation/content checklist, not legal advice.
