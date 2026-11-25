# Store operations

## Configuration

Set the names in `.env.example` in the storefront deployment. Set `NEXT_PUBLIC_SITE_URL` to the actual HTTPS origin in production and localhost during development. Do not commit real credentials. New variables are documented without changing existing secrets.

Clerk SDK telemetry is disabled by default through `next.config.ts`, including its server startup notices. The [documented Next.js opt-out](https://clerk.com/docs/guides/how-clerk-works/security/clerk-telemetry) uses `NEXT_PUBLIC_CLERK_TELEMETRY_DISABLED=1`. To opt back in, set it to `0` and rebuild the deployment.

MongoDB must support multi-document transactions (Atlas or a replica set). Mongoose creates the declared indexes; ensure the database account can create collections and indexes. Unique checkout/session indexes protect retries. Review duplicate legacy session IDs before adding a unique index.

## Admin access

Set a trusted operator's Clerk **public metadata** to `{"role":"admin"}` using Clerk's dashboard or trusted backend. Customers cannot change this metadata from the storefront. Visit `/admin` to record stock levels, shipments, deliveries, received returns and refunds. Every admin API checks the authenticated role independently.

The dashboard shows the most recent 100 orders and up to 200 products. Public catalogue pages use server-side pagination.

Stock counts are available sellable units. Existing products with missing/null stock preserve legacy untracked availability. Set actual stock counts through /admin before relying on inventory enforcement. Once a count exists, checkout decrements it atomically, rejects insufficient quantities, and restores an unpaid or cancelled reservation once. Returned merchandise is not automatically restocked because it may be damaged.

## Stripe

Configure `/api/webhook` with its Stripe signing secret. Subscribe to:

- `checkout.session.completed`
- `checkout.session.expired`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `refund.created`
- `refund.updated`

Demo mode is enabled by default and rejects Stripe live keys and live webhook events. Only test card checkout is offered. UPI is not displayed as a working payment option.

Stripe checkout and refund requests use idempotency keys. Completion checks the stored total in paise, INR currency, user identity and session reference. Repeated completion events preserve later fulfilment states. Expired events cannot cancel paid orders.

When cancellation is recorded, paid orders request a Stripe refund. If Stripe is temporarily unavailable, the cancellation remains recorded and the recovery job retries. Refund progress must not be described as complete before Stripe reports success. A returned refund order must be received and checked by an operator before the operator requests its refund.

## Email and recovery

This showcase uses MetaMart <onboarding@resend.dev>. No domain is required for testing, but Resend only permits delivery to the email associated with your Resend account. For other recipients, verify a domain and change RESEND_FROM_EMAIL. Order changes write durable mail jobs in the same transaction. The response schedules immediate processing through Next.js `after()`; email failure does not prevent an order action. Resend idempotency keys and database leases reduce duplicate delivery. External providers do not offer an unlimited exactly-once guarantee.

The existing daily Vercel Cron route `/api/cron/delivery-email` now processes pending mail, recorded deliveries, interrupted checkouts and failed refund requests. A local CRON_SECRET was generated in .env.local; configure it separately in the hosting environment when deploying. The daily schedule is retained; use a more frequent schedule only if supported by your hosting plan. Failed immediate attempts may wait for this recovery run. Unpaid Stripe sessions normally release reservations through expiry webhooks.

Newsletter requests are stored as unconfirmed until the customer uses the emailed confirmation link. Expired links must be requested again. Product-update campaigns and automated unsubscribe campaigns are not implemented; handle removal requests through support.

## Existing orders

Cancellation automatically reconciles directly linked legacy **test** sessions
whose timestamp order IDs predate the INR checkout. Those sessions may use USD
or a paid amount different from the historical displayed total. The store keeps
the historical total and separately records Stripe's actual amount/currency for
refund verification. This exception never applies to live payments or modern
Clerk-linked checkouts; ownership and Stripe order/session references must match.

Earlier releases allowed client-created confirmed orders. Do not infer that an old confirmed order was paid.

Run `node scripts/reconcile-orders.mjs` for a read-only reconciliation report against Stripe, then `node scripts/reconcile-orders.mjs --apply` only after reviewing it. The script verifies matching INR amount, order metadata and paid session status before backfilling payment references. It does not invent deliveries, refunds, customer IDs or stock levels. Old verified-email owners can access legacy orders without Clerk IDs.

No production records are changed as part of source editing or tests.

## Verification boundaries

Unit tests cover paise arithmetic, shipping/discount boundaries, malformed carts, addresses, return windows, state transitions, payment matching and request validation. Browser tests exercise search, filters, wishlist/cart persistence, quantity changes, cookie dialogs and anonymous API rejection with catalogue/quote fixtures.

A successful local build or fixture test does not verify live Clerk sign-in, a real Stripe payment/refund, MongoDB transaction concurrency, Resend delivery, or a carrier event. Verify those using isolated test accounts and test payment keys before enabling sales with this revision.
