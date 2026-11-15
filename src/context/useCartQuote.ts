"use client";
import { useEffect, useState } from "react";
import { useBrowserStorage } from "./useBrowserStorage";
import { CartItem, Quote } from "@/types/store";
import { fetchJSON, jsonRequest } from "@/lib/client";
const validCode = (value: unknown): value is string =>
  typeof value === "string";
export function useCartQuote(items: CartItem[], hydrated: boolean) {
  const [codes, setCodes] = useBrowserStorage("metamart_coupon_v2", validCode);
  const couponCode = codes[0] || "";
  const key = JSON.stringify({
    items: items.map(({ id, quantity }) => ({ id, quantity })),
    couponCode,
  });
  const [result, setResult] = useState<{
    key: string;
    quote?: Quote;
    error?: string;
  }>({ key: "" });
  useEffect(() => {
    if (!hydrated || !items.length) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchJSON<Quote>("/api/cart/quote", {
        ...jsonRequest(JSON.parse(key)),
        signal: controller.signal,
      })
        .then((quote) => setResult({ key, quote }))
        .catch((error) => {
          if (!controller.signal.aborted)
            setResult({
              key,
              error:
                error instanceof Error
                  ? error.message
                  : "Unable to calculate total",
            });
        });
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, hydrated, items.length]);
  return {
    quote: result.key === key ? result.quote : undefined,
    error: result.key === key ? result.error : undefined,
    loading: !!items.length && (!hydrated || result.key !== key),
    couponCode,
    setCoupon: (code: string) => setCodes(() => (code ? [code] : [])),
  };
}
