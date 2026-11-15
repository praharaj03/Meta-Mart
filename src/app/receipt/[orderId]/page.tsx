import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser, ownerFilter } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import Receipt from "@/components/Receipt";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
export const metadata = {
  title: "Order receipt",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  await auth.protect();
  const user = await requireUser();
  await connectDB();
  const order = await Order.findOne({
    orderId: (await params).orderId,
    ...ownerFilter(user),
  })
    .select("-checkoutKey -stripeSessionId -paymentIntentId -refundId")
    .lean();
  if (!order) notFound();
  return (
    <>
      <Navbar />
      <main id="main-content" className="page-shell">
        <Link
          href="/orders"
          className="inline-block mb-6 text-emerald-300 text-sm"
        >
          ← Your orders
        </Link>
        <Receipt order={JSON.parse(JSON.stringify(order))} />
      </main>
      <Footer />
    </>
  );
}
