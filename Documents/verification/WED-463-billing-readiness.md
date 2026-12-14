# Vendor subscription activation

Oracle inspection on 14 December 2026 found no configured Stripe API key or webhook signing secret in either container configuration or the running process. No payment, subscription or customer was created. The existing ClamAV service is healthy and CLAMD_HOST is configured.

The product offers the free assistant and claimed profile tools immediately. Paid checkout remains unavailable until the operator configures Stripe through the existing secret-file mechanism. Paid API routes never substitute a free or administrative entitlement for payment.

Activation requires the live Stripe secret key and signing secret, subscription created/updated/deleted events delivered to the existing signed /billing/webhook endpoint, and a customer portal configured for cancellation at period end. Verify hosted checkout, renewal, payment failure, cancellation and re-subscription using Stripe test mode in isolation before enabling real payments. The production webhook ignores test-mode vendor entitlements.

The recurring price is AUD 19.00 per month, quantity one, with a combined 5,000,000-byte PDF library. Existing couple-invited quotation workflows remain available; the new consented assistant conversations and their replies/files are subscription-gated. This extends the existing vendor subscription, publication, sales-stage and private AFP authorities.

Primary references: https://docs.stripe.com/api/checkout/sessions/create and https://docs.stripe.com/billing/subscriptions/webhooks .

Follow-up: the primary checkout's existing gitignored .env contains valid live credentials for the user's Australian Stripe account, and the account already has an enabled https://omnyid.com/billing/webhook endpoint subscribed to checkout completion and subscription created/updated/deleted events. Runtime configuration can consume those existing credentials through secret files after the portal permission is enabled. A separate OmnyID vendor portal configuration will provide cancellation at period end without changing other applications' portals or webhooks. Activation and live checkout validation remain pending; the release evidence records the observed configuration state.

Provider response during setup: HTTP 403, more_permissions_required, missing customer_portal_write. The user was asked to enable Customer Portal Write on the existing restricted key. Checkout additionally requires an explicitly configured vendor portal so cancellation cannot be advertised without working controls. No charge, subscription or customer was created by the denied request.

Staging also confirmed that the production startup policy rejects a partially configured Stripe setup. Activation must provide the existing valid Wedding product/price configuration alongside both secrets, then rerun strict staging startup. A synthetic partial signing-secret experiment was removed; the release candidate keeps billing unconfigured and its webhook rejects requests with HTTP 503. No verification bypass is enabled.
