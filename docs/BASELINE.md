# MetaMart baseline and Phase 1 checklist

19 December 2026 · Branch `audit/metamart-baseline` · Audited commit `00fea7c`

## Application map

| Area | Existing behavior to preserve |
| --- | --- |
| Storefront | 17 App Router pages and 19 API route files. The home and product detail pages read the catalogue on the server. The shop uses a paginated products API, request caching and filters. Cart and wishlist use browser storage, and the checkout address draft uses session storage. |
| Design | Tailwind 4, shared dark emerald CSS tokens, system typography, reusable buttons, panels and native dialogs. Existing accessibility features include a skip link, visible focus styles and reduced-motion rules. |
| Identity | Clerk supplies session context through the proxy. Private pages and API handlers check access on the server. The order owner filter uses Clerk ID and supports verified-email ownership of older orders that lack a user ID. Admin operations check the trusted role. |
| Data | Nine models under `src/models` cover products, orders, reviews, coupons, customers blocked by email, complaints, subscribers, email jobs and rate limits. The retired push subscription route also defines a cleanup model. Orders snapshot their line items. Missing stock remains valid for legacy products. |
| Checkout | The server verifies the quote in paise, reserves tracked inventory and coupon capacity in a MongoDB transaction, and creates a Stripe Checkout session with an idempotency key. Webhook and return verification use Stripe session data. Historical test payments have a separate reconciliation path. |
| After purchase | Owner-scoped orders and receipts, browser printing and PDF generation, cancellation before dispatch, and returns within 30 days of recorded delivery. Fulfilment and refunds use recorded state transitions. Order mail uses a transactional outbox with retries through Resend and a daily recovery cron. |
| Verification | Node's test runner covers pricing, state transitions, payment matching, cancellation, legacy orders, cart recovery, caching, auth redirects and PDFs. Playwright exercises desktop and mobile Chromium layouts using catalogue and quote fixtures. |

Installed versions included Next.js 16.4.6, React 19.3.1, TypeScript 5.9.2, Tailwind 4.1.13, Mongoose 9.12.1, Clerk 7.10.0, Stripe 21.0.1, Resend 6.25.0 and Playwright 1.65.1. The checks ran on Windows with Node 22.19.0 and npm 11.21.0.

## Check results

A clean snapshot contained only files from the audited commit and dependencies installed from the lockfile with `npm ci --offline`. Tests targeted localhost with external writes disabled through isolated configuration.

| Command | Observed result |
| --- | --- |
| `npm run lint` | Workspace failed with two errors in an ignored test artifact. Clean snapshot passed. |
| `npm run typecheck` | Existing workspace passed. Fresh snapshot failed with TS2307 on the JPEG import. Same snapshot passed after the production build. |
| `npm test` | All 41 tests passed in both runs. |
| `npm run build` | Workspace stopped on a filesystem access error scanning local QA output. Clean production build passed and generated 32 static pages. |
| `npm run test:browser` | Initial sandboxed run stopped when Edge was denied access to localhost. The full localhost rerun passed all 22 tests across the two viewport projects in one minute. |

## Baseline findings

1. **Clean-checkout typecheck fails.** The home page imports a JPEG. On a fresh checkout, standalone TypeScript cannot resolve it until Next generates `next-env.d.ts`. Typecheck passed after the build generated the declarations. The CI workflow currently typechecks before building. [Home page](../src/app/page.tsx) · [CI workflow](../.github/workflows/checks.yml)
2. **Generated files affect local checks.** Workspace lint found two CommonJS import errors in an ignored file under `test-results`. Turbopack could not read an ignored TestSprite artifact while scanning CSS sources. Both commands passed on the clean snapshot. [ESLint configuration](../eslint.config.mjs) · [Git ignores](../.gitignore) · [Global stylesheet](../src/app/globals.css)
3. **The homepage presents a celebrity partnership as fact.** The hero calls Virat Kohli the brand ambassador. The checked-in attribution describes a different filename from the displayed portrait. The repository review found no confirmation of the endorsement. [Homepage hero](../src/app/page.tsx) · [Photo attribution](../public/images/ATTRIBUTION.md)
4. **Review summaries can disagree.** Cards use the product's stored rating and review count. The detail page recomputes both from the latest 100 review records. A product with more than 100 reviews can show two different summaries. [Catalogue query](../src/lib/catalog.ts) · [Product card](../src/components/ProductCard.tsx) · [Product detail](../src/components/ProductDetails.tsx)
5. **Reconciled legacy payments need clearer receipts.** The orders page explains that a legacy test refund follows the original Stripe amount and currency. The screen receipt and PDF present INR order values without that distinction. Preserve historical totals and distinguish any verified original charge. [Payment policy](../src/lib/payment-policy.ts) · [Orders](../src/app/orders/page.tsx) · [Receipt](../src/components/Receipt.tsx) · [PDF](../src/utils/generateReceipt.ts)
6. **Automation and documentation have gaps.** The checked-in CI workflow omits Playwright. The browser suite checks anonymous access and shopping flows, while signed-in receipt, admin and payment recovery journeys lack comparable browser coverage. SECURITY.md still names the former middleware path, EmailJS and an older Next.js version. [CI](../.github/workflows/checks.yml) · [Browser tests](../tests/browser) · [Security documentation](../SECURITY.md)

## Proposed Phase 1 checklist

- [ ] Make a fresh `npm ci` followed by `npm run typecheck` work. Generate Next declarations before TypeScript. Keep the generated declarations untracked.
- [ ] Scope lint and Tailwind discovery so ignored QA output cannot break either check. Verify both a clean checkout and a workspace with generated results.
- [ ] Add the existing browser suite to CI with an installed browser, a local server, fixtures and test-only Clerk configuration. Keep production data and services outside the run.
- [ ] Resolve the homepage endorsement and displayed image attribution against owner-provided evidence. Use factual store copy if the partnership cannot be confirmed.
- [ ] Agree on a verified source for review totals across the card and detail page. Exercise zero reviews, more than 100 reviews and older records without a trustworthy aggregate.
- [ ] Check current and legacy receipts with synthetic orders. Cover a historic charge that differs from the displayed total, missing payment details, refunds, long orders, and print/PDF consistency. Keep order snapshots intact.
- [ ] Add targeted coverage for receipt tear-off by touch and keyboard, focus visibility, reduced motion, and narrow screens. Use disposable users and a transaction-capable test database for owner, admin and order-lifecycle checks. Mock payment and mail side effects.
- [ ] Update stale operational references and run lint, typecheck, unit tests, the production build and browser tests at the end of each implementation phase. Record first-run failures and reruns separately.

## Environment and verification limits

This audit introduced no environment variables, dependency changes or migrations. The production homepage returned HTTP 200. Local browser tests used a Clerk development instance and a local server. Production database writes, payment or refund execution, customer email delivery and reconciliation jobs were outside this baseline. Replica-set concurrency, authenticated customer/admin journeys, provider delivery and production deployment parity still require separate verification.
