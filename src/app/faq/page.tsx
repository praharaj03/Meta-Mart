import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Link from "next/link";
export const metadata = {
  title: "Delivery, returns & help",
  alternates: { canonical: "/faq" },
};
const questions = [
  [
    "shipping",
    "How much does delivery cost?",
    "Standard delivery is free for merchandise subtotals of ₹499 or more, before discounts. Delivery is ₹99 below that amount. Estimated delivery is 3–7 business days.",
  ],
  [
    "returns",
    "What is the return policy?",
    "Request a return or replacement from Orders within 30 days of recorded delivery. Items should be in their original condition with packaging. Our team reviews each request and arranges the next steps.",
  ],
  [
    "payment",
    "How can I pay?",
    "Pay by card through Stripe’s secure checkout. All amounts are in Indian rupees (INR), with applicable taxes included. UPI is not available yet.",
  ],
  [
    "cancel",
    "Can I cancel an order?",
    "You can cancel an order before it is dispatched. Captured payments are refunded to the original payment method. Bank processing times vary; follow refund progress on your Orders page.",
  ],
  [
    "tracking",
    "Where is my order?",
    "Visit Orders for payment, fulfilment, tracking and return updates. Statuses change when actual events are recorded. Delivery estimates are estimates, not confirmations.",
  ],
  [
    "support",
    "How can I contact support?",
    "Send us a message through Contact. Never share passwords, card details or OTPs.",
  ],
];
export default function FAQ() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="page-shell max-w-4xl">
        <p className="eyebrow text-xs text-emerald-300">A little clarity</p>
        <h1 className="text-4xl font-bold mt-3 mb-9">How can we help?</h1>
        <div className="space-y-4">
          {questions.map(([id, title, body]) => (
            <details key={id} id={id} className="panel p-5 scroll-mt-28">
              <summary className="cursor-pointer font-bold min-h-8">
                {title}
              </summary>
              <p className="muted text-sm leading-8 mt-4">{body}</p>
            </details>
          ))}
        </div>
        <Link href="/contact" className="button-primary mt-8">
          Contact our team
        </Link>
      </main>
      <Footer />
    </>
  );
}
