# Vendor subscription activation

Oracle inspection on 14 December 2026 found no configured Stripe API key or webhook signing secret in either container configuration or the running process. No payment, subscription or customer was created. The existing ClamAV service is healthy and CLAMD_HOST is configured.

The product offers the free assistant and claimed profile tools immediately. Paid checkout remains unavailable until the operator configures Stripe through the existing secret-file mechanism. Paid API routes never substitute a free or administrative entitlement for payment.

Activation requires the live Stripe secret key and signing secret, subscription created/updated/deleted events delivered to the existing signed /billing/webhook endpoint, and a customer portal configured for cancellation at period end. Verify hosted checkout, renewal, payment failure, cancellation and re-subscription using Stripe test mode in isolation before enabling real payments. The production webhook ignores test-mode vendor entitlements.

The recurring price is AUD 19.00 per month, quantity one, with a combined 5,000,000-byte PDF library. Existing couple-invited quotation workflows remain available; the new consented assistant conversations and their replies/files are subscription-gated. This extends the existing vendor subscription, publication, sales-stage and private AFP authorities.

Primary references: https://docs.stripe.com/api/checkout/sessions/create and https://docs.stripe.com/billing/subscriptions/webhooks .
