# MetaMart

A dark ecommerce showcase built with Next.js, React, Clerk, MongoDB and Stripe. All prices are Indian rupees (INR); prices include applicable taxes.

## Run locally

Use Node.js 22 or newer. Run `npm ci`, copy `.env.example` to `.env.local`, fill in the required values, then run `npm run dev`.

The database must be MongoDB Atlas or a replica set because checkout, stock reservations, coupon capacity and order updates use transactions.

## Checks

- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run test:browser` (uses installed Microsoft Edge by default; override `PLAYWRIGHT_CHANNEL` to use Chrome)

Browser tests use catalogue and quote fixtures. They do not charge cards or send mail.

## Store behaviour

- Search, category, price/rating filters, sorting and server-side pagination.
- Product detail pages rendered on the server, with private verified-purchase checks for reviews.
- Browser-local cart and wishlist; session-only checkout address draft.
- Checkout reads prices and customer identity on the server. Integer paise arithmetic avoids monetary rounding drift.
- Tax-inclusive product prices. No extra flat tax is added.
- Free delivery from ₹499 merchandise subtotal before discounts; ₹99 below.
- Coupons apply to merchandise, not delivery.
- Stock and coupon capacity are reserved at checkout and released when unpaid sessions expire.
- Confirmed payments update orders through verified Stripe events. Redirect query parameters do not prove payment.
- Cancellation before dispatch; returns within 30 days of recorded delivery.
- Fulfilment and refund progress use recorded events rather than elapsed-time simulations.
- Newsletter signup confirms subscriptions for promotional news and offers. Resend test delivery is limited to the account email; no domain is needed for that demo.
- Chat is off by default on both server and client. If enabling it, select a currently supported Gemini model in configuration.

## Operations and existing data

See [operations](docs/OPERATIONS.md) for environment setup, admin access, webhooks, email retry processing, stock configuration, existing-order reconciliation and verification limits.

## Dark theme

```css
:root {
  --background: #090d12;
  --surface: #121a23;
  --surface-raised: #19232e;
  --foreground: #e8edf2;
  --muted: #a7b5c4;
  --accent: #34d399;
  --line: #293441;
}
```
