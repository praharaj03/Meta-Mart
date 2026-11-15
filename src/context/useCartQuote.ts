"use client";
import { useEffect, useState } from "react";
import { useBrowserStorage } from "./useBrowserStorage";
import { CartItem, Quote } from "@/types/store";
import { fetchJSON, jsonRequest } from "@/lib/client";
import { previewCartQuote } from "@/lib/pricing";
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
        .then((quote) => {
          if (!controller.signal.aborted) setResult({ key, quote });
        })
        .catch((error) => {
          if (!controller.signal.aborted)
            setResult((previous) => ({
              ...previous,
              key,
              error:
                error instanceof Error
                  ? error.message
                  : "Unable to calculate total",
            }));
        });
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, hydrated, items.length]);
  const quote = result.key === key && !result.error ? result.quote : undefined;
  let previewQuote = quote;
  let previewError: string | undefined;
  if (!previewQuote && hydrated && items.length) {
    try {
      previewQuote = previewCartQuote(items, couponCode, result.quote);
    } catch (error) {
      previewError =
        error instanceof Error ? error.message : "Unable to calculate total";
    }
  }
  return {
    quote,
    previewQuote,
    error: (result.key === key ? result.error : undefined) || previewError,
    loading: !!items.length && (!hydrated || result.key !== key),
    couponCode,
    setCoupon: (code: string, verified?: Quote) => {
      if (verified)
        setResult({
          key: JSON.stringify({
            items: items.map(({ id, quantity }) => ({ id, quantity })),
            couponCode: code,
          }),
          quote: verified,
        });
      setCodes(() => (code ? [code] : []));
    },
  };
}
