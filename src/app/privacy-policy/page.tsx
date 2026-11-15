import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { SUPPORT_EMAIL } from "@/lib/store";
export const metadata = {
  title: "Privacy policy",
  alternates: { canonical: "/privacy-policy" },
};
export default function Privacy() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="page-shell max-w-4xl">
        <p className="eyebrow text-xs text-emerald-300">Your information</p>
        <h1 className="text-4xl font-bold mt-3">Privacy policy</h1>
        <p className="muted text-sm mt-4 mb-8">Updated 15 November 2026</p>
        <article className="prose-legal space-y-7">
          {[
            [
              "Information used by the store",
              "We use your verified account ID and email, recipient name, delivery address, telephone number, purchased items and payment references to manage orders. Contact messages include the information you submit. Reviews store purchase-verification details privately; public reviews show only a display name, rating, comment and date.",
            ],
            [
              "Payments and service providers",
              "Clerk handles account authentication. Stripe processes card payments; our store does not collect full card details. MongoDB stores store records. Resend sends transactional and subscription-confirmation emails. Vercel hosts the application. These providers process information needed to supply their services.",
            ],
            [
              "Browser storage and cookies",
              "Essential cookies support authentication and record your cookie preferences. Cart and wishlist items are stored in your browser. Checkout address drafts use session storage and are removed after confirmed payment. Optional analytics and marketing preferences default to off. No analytics or advertising trackers are currently installed. You can change preferences from the footer.",
            ],
            [
              "Newsletter",
              "Newsletter signup requires confirmation through an emailed link. Unconfirmed requests do not subscribe you to product updates. To withdraw a subscription or request deletion, contact our team using the email address below.",
            ],
            [
              "Shopping assistant",
              "If enabled, the AI shopping assistant sends the messages you enter to Google to generate responses. Do not include personal, payment or confidential information. The assistant cannot access your private order records.",
            ],
            [
              "Security and retention",
              "Order access is checked against your verified account. We use validation, request limits and payment-provider verification to protect store operations. We retain order records as needed to fulfil orders, handle support and satisfy applicable recordkeeping obligations. We do not promise that any service is completely secure.",
            ],
            [
              "Your requests",
              "You can ask about your information, request corrections or deletion, and withdraw newsletter consent by contacting us from your account email. Some records may need to be retained for payment, dispute or applicable recordkeeping requirements.",
            ],
          ].map(([title, body]) => (
            <section key={title}>
              <h2 className="text-xl font-bold mb-3">{title}</h2>
              <p>{body}</p>
            </section>
          ))}
          <p>
            Privacy questions:{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          </p>
        </article>
      </main>
      <Footer />
    </>
  );
}
