import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { connectDB } from "@/lib/db";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AdminPanel from "@/components/AdminPanel";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Store administration",
  robots: { index: false, follow: false },
};
export default async function Admin() {
  await auth.protect();
  const user = await requireUser();
  if (!user.admin) notFound();
  await connectDB();
  const [products, orders] = await Promise.all([
    Product.find().sort({ name: 1 }).limit(200).lean(),
    Order.find()
      .select("-checkoutKey -stripeSessionId -paymentIntentId -refundId")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
  ]);
  return (
    <>
      <Navbar />
      <main id="main-content" className="page-shell">
        <p className="eyebrow text-xs text-emerald-300">Administrator</p>
        <h1 className="text-4xl font-bold mt-3 mb-8">Store operations</h1>
        <AdminPanel
          products={JSON.parse(JSON.stringify(products))}
          orders={JSON.parse(JSON.stringify(orders))}
        />
      </main>
      <Footer />
    </>
  );
}
