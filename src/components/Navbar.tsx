"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { FiMenu, FiX, FiSearch, FiHeart, FiShoppingBag } from "react-icons/fi";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useAppAuth } from "@/context/AppAuthContext";
export default function Navbar() {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const pathname = usePathname();
  const loginHref = `/login?redirect_url=${encodeURIComponent(pathname)}`;
  const { items } = useCart();
  const wishlist = useWishlist();
  const { isSignedIn, isLoaded } = useAppAuth();
  const links = [
    ["/shop", "Shop"],
    ["/orders", "Orders"],
    ["/faq", "Help"],
    ["/contact", "Contact"],
  ];
  function submit(e: FormEvent) {
    e.preventDefault();
    router.push(`/shop?q=${encodeURIComponent(query.trim())}`);
    setSearch(false);
    setMenu(false);
  }
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[#293441] bg-[#090d12]/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link
          href="/"
          aria-label="MetaMart home"
          className="display-font shrink-0 text-xl font-extrabold sm:text-2xl"
        >
          Meta<span className="text-emerald-300">Mart</span>
          <span className="hidden xl:inline ml-3 text-[10px] font-medium tracking-widest text-slate-400">
            EVERYDAY, CONSIDERED.
          </span>
        </Link>
        <nav aria-label="Main navigation" className="hidden lg:flex gap-6">
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className={`text-sm font-semibold ${pathname === href ? "text-emerald-300" : "text-slate-300 hover:text-white"}`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            className="icon-button border-transparent"
            aria-label="Search products"
            aria-expanded={search}
            aria-controls="nav-search"
            onClick={() => setSearch((v) => !v)}
          >
            <FiSearch />
          </button>
          <Link
            href="/wishlist"
            className="icon-button border-transparent relative"
            aria-label={`Wishlist, ${wishlist.items.length} items`}
          >
            <FiHeart />
            {wishlist.items.length > 0 && (
              <span className="absolute -top-1 -right-1 text-[10px] rounded-full bg-emerald-300 text-emerald-950 px-1.5">
                {wishlist.items.length}
              </span>
            )}
          </Link>
          <Link
            href="/cart"
            className="icon-button border-transparent relative"
            aria-label={`Cart, ${items.reduce((s, i) => s + i.quantity, 0)} items`}
          >
            <FiShoppingBag />
            {items.length > 0 && (
              <span className="absolute -top-1 -right-1 text-[10px] rounded-full bg-emerald-300 text-emerald-950 px-1.5">
                {items.reduce((s, i) => s + i.quantity, 0)}
              </span>
            )}
          </Link>
          <div className="hidden sm:flex min-w-8 justify-center">
            {isLoaded &&
              (isSignedIn ? (
                <UserButton />
              ) : (
                <Link href={loginHref} className="button-secondary px-3">
                  Sign in
                </Link>
              ))}
          </div>
          <div className="lg:hidden">
            <button
              className="icon-button"
              aria-label={menu ? "Close menu" : "Open menu"}
              aria-expanded={menu}
              aria-controls="mobile-navigation"
              onClick={() => setMenu((v) => !v)}
            >
              {menu ? <FiX /> : <FiMenu />}
            </button>
          </div>
        </div>
      </div>
      {search && (
        <form
          id="nav-search"
          role="search"
          onSubmit={submit}
          className="mx-auto flex max-w-3xl gap-2 px-4 pb-4"
        >
          <label className="sr-only" htmlFor="nav-query">
            Search products
          </label>
          <input
            id="nav-query"
            className="field flex-1"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={100}
            placeholder="What are you looking for?"
            onKeyDown={(e) => {
              if (e.key === "Escape") setSearch(false);
            }}
          />
          <button className="button-primary" type="submit">
            Search
          </button>
        </form>
      )}
      {menu && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="lg:hidden grid gap-1 border-t border-[#293441] p-4"
        >
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="rounded-lg px-4 py-3 hover:bg-[#19232e]"
              onClick={() => setMenu(false)}
            >
              {label}
            </Link>
          ))}
          {isSignedIn ? (
            <div className="p-3">
              <UserButton />
            </div>
          ) : (
            <Link
              href={loginHref}
              className="button-secondary justify-start"
              onClick={() => setMenu(false)}
            >
              Sign in
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
