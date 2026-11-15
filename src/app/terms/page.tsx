import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Link from "next/link";
import { SUPPORT_EMAIL } from "@/lib/store";
export const metadata = {
  title: "Terms & store policies",
  alternates: { canonical: "/terms" },
};
export default function Terms() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="page-shell max-w-4xl">
        <p className="eyebrow text-xs text-emerald-300">Store information</p>
        <h1 className="text-4xl font-bold mt-3">Terms & policies</h1>
        <p className="muted text-sm mt-4 mb-8">Updated 15 November 2026</p>
        <article className="prose-legal space-y-7">
          {[
            [
              "Prices and payment",
              "All amounts are in Indian rupees (INR). Product prices include applicable taxes. Delivery and eligible discounts are shown separately before payment. We verify the current price and availability on the server before opening Stripe checkout. Card payments are processed by Stripe. UPI is not currently supported.",
            ],
            [
              "Delivery",
              "Standard delivery is free for merchandise subtotals of ₹499 or more before discounts, and ₹99 below that threshold. Estimated delivery is 3–7 business days. Estimates are not guarantees. Recorded shipment and delivery updates appear in Orders.",
            ],
            [
              "Cancellation",
              "Orders may be cancelled before dispatch through Orders. Captured payments are refunded to the original payment method. A refund request and a completed refund are separate events; bank processing times vary. Check Orders for the recorded refund status.",
            ],
            [
              "Returns and replacements",
              "You may request a return or replacement within 30 days of recorded delivery. Items should be in their original condition with packaging. Include the reason for the request. Our team reviews requests and arranges pickup or other next steps. Refunds are processed after returned items are received and checked. Replacement availability depends on stock.",
            ],
            [
              "Accounts and reviews",
              "Keep your sign-in details secure. You can access only your own orders. Reviews require a verified purchase and should describe your experience without publishing private information. We may moderate abusive or misleading content.",
            ],
            [
              "Availability and promotions",
              "Products and promotions are subject to availability. Coupon minimums apply to merchandise subtotals, excluding delivery. Coupon discounts do not reduce delivery charges. Checkout temporarily reserves available stock and coupon capacity; expired unpaid reservations are released.",
            ],
            [
              "Contact and privacy",
              "For questions about an order or these policies, contact our team. Please do not send passwords, OTPs or card details. Our Privacy Policy explains how the store handles account, order and contact information.",
            ],
          ].map(([title, body]) => (
            <section key={title}>
              <h2 className="text-xl font-bold mb-3">{title}</h2>
              <p>{body}</p>
            </section>
          ))}
          <p>
            <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> ·{" "}
            <Link href="/privacy-policy">Privacy policy</Link>
          </p>
        </article>
      </main>
      <Footer />
    </>
  );
}
