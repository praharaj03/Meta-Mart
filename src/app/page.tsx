import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import viratKohliPortrait from "../../public/vk18.jpeg";
import { listProducts } from "@/lib/catalog";
import { ProductView } from "@/types/store";
export const dynamic = "force-dynamic";
export default async function Home() {
  let products: ProductView[] = [];
  let unavailable = false;
  try {
    products = (await listProducts({ limit: 4 })).products;
  } catch {
    unavailable = true;
  }
  return (
    <>
      <Navbar />
      <main id="main-content">
        <section className="relative border-b border-[#293441] overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,#12382b55,transparent_60%)]" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-32 pb-16 lg:pt-40 lg:pb-24 grid lg:grid-cols-2 items-center gap-12">
            <div>
              <p className="eyebrow text-xs text-emerald-300 mb-6">
                Considered essentials. Everyday value.
              </p>
              <h1 className="display-font font-bold text-5xl sm:text-6xl lg:text-7xl leading-[1.05]">
                Good things.
                <br />
                <span className="text-emerald-300">
                  Made for your everyday.
                </span>
              </h1>
              <p className="muted text-lg leading-8 max-w-lg mt-7">
                Discover technology, style, and home essentials worth making
                room for. Simple shopping, clear prices, all in rupees.
              </p>
              <div className="flex flex-wrap gap-3 mt-8">
                <Link className="button-primary px-7 py-4" href="/shop">
                  Explore the collection →
                </Link>
                <Link className="button-secondary px-7 py-4" href="/faq">
                  Delivery & returns
                </Link>
              </div>
              <div className="grid grid-cols-3 gap-4 border-t border-[#293441] mt-10 pt-6 text-sm">
                <div>
                  <b className="text-emerald-200">₹499+</b>
                  <p className="muted mt-1 text-xs">Free delivery</p>
                </div>
                <div>
                  <b className="text-emerald-200">30 days</b>
                  <p className="muted mt-1 text-xs">Return window</p>
                </div>
                <div>
                  <b className="text-emerald-200">Secure</b>
                  <p className="muted mt-1 text-xs">Card checkout</p>
                </div>
              </div>
            </div>
            <figure className="relative min-w-0">
              <div className="relative isolate overflow-hidden rounded-3xl border border-[#345447] bg-[#121a23] shadow-2xl shadow-emerald-950/30">
                <Image
                  src={viratKohliPortrait}
                  alt="Black and white portrait of Virat Kohli wearing a black sports shirt"
                  preload
                  placeholder="blur"
                  sizes="(max-width: 1023px) calc(100vw - 32px), 560px"
                  className="aspect-[4/5] w-full object-cover object-bottom"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090d12] via-transparent to-[#090d12]/10"
                />
                <div className="absolute left-5 right-5 top-5 flex items-center justify-between gap-3 sm:left-7 sm:right-7 sm:top-7">
                  <span className="rounded-full border border-white/20 bg-[#090d12]/75 px-3 py-2 text-[10px] font-semibold uppercase tracking-[.16em] text-emerald-200 backdrop-blur-md">
                    MetaMart × Virat Kohli
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full bg-emerald-300"
                  />
                </div>
                <div className="absolute inset-x-6 bottom-6 sm:inset-x-8 sm:bottom-8">
                  <p className="eyebrow text-[10px] text-emerald-300 sm:text-xs">
                    Our brand ambassador
                  </p>
                  <p className="display-font mt-2 text-4xl font-bold tracking-tight text-white sm:text-5xl">
                    Virat Kohli
                  </p>
                  <p className="mt-3 max-w-xs text-sm leading-6 text-slate-200">
                    Excellence in every game.
                    <br />
                    Everyday essentials, considered.
                  </p>
                </div>
              </div>
            </figure>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
          <div className="flex flex-wrap justify-between items-end gap-4 mb-8">
            <div>
              <p className="eyebrow text-xs text-emerald-300">
                Fresh from the collection
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold mt-3">
                Worth a closer look.
              </h2>
            </div>
            <Link className="text-emerald-300 text-sm py-3" href="/shop">
              View all products →
            </Link>
          </div>
          {products.length ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <div className="panel p-8">
              <p className="muted">
                {unavailable
                  ? "The collection is temporarily unavailable. Please try the shop again shortly."
                  : "New products are on their way."}
              </p>
              <Link className="button-secondary mt-4" href="/shop">
                Visit the shop
              </Link>
            </div>
          )}
        </section>
        <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-16">
          <div className="panel p-7 sm:p-10 grid md:grid-cols-3 gap-8">
            {[
              [
                "01",
                "Prices you can understand",
                "Everything is priced in Indian rupees, with applicable taxes included.",
              ],
              [
                "02",
                "Delivery, made clear",
                "Free delivery from ₹499. Track recorded order updates from your account.",
              ],
              [
                "03",
                "Help when you need it",
                "Contact our team and request eligible returns within 30 days of delivery.",
              ],
            ].map(([n, title, body]) => (
              <div key={n}>
                <p className="eyebrow text-xs text-emerald-300">{n}</p>
                <h3 className="font-bold text-lg mt-3">{title}</h3>
                <p className="muted text-sm leading-7 mt-3">{body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
