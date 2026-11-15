"use client";
import { useCallback, useSyncExternalStore } from "react";
const memory = new Map<string, string>();
const subscribe = (notify: () => void) => {
  window.addEventListener("storage", notify);
  window.addEventListener("metamart-storage", notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener("metamart-storage", notify);
  };
};
export function readStorage(key: string) {
  try {
    return localStorage.getItem(key) || memory.get(key) || "[]";
  } catch {
    return memory.get(key) || "[]";
  }
}
export function writeStorage(key: string, value: unknown) {
  const json = JSON.stringify(value);
  memory.set(key, json);
  try {
    localStorage.setItem(key, json);
  } catch {
    /* Memory state still works when storage is unavailable. */
  }
  window.dispatchEvent(new Event("metamart-storage"));
}
export function useBrowserStorage<T>(
  key: string,
  validate: (item: unknown) => item is T,
) {
  const snapshot = useSyncExternalStore(
    subscribe,
    useCallback(() => readStorage(key), [key]),
    () => "[]",
  );
  let items: T[] = [];
  try {
    const value: unknown = JSON.parse(snapshot);
    if (Array.isArray(value)) items = value.filter(validate);
  } catch {
    /* Ignore damaged local storage. */
  }
  const update = useCallback(
    (updater: (prev: T[]) => T[]) => {
      let current: T[] = [];
      try {
        const value: unknown = JSON.parse(readStorage(key));
        if (Array.isArray(value)) current = value.filter(validate);
      } catch {}
      writeStorage(key, updater(current));
    },
    [key, validate],
  );
  return [items, update] as const;
}
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

export function migrateLegacyStorage() {
  try {
    localStorage.removeItem("metamart_checkout_draft");
    localStorage.removeItem("mm_orders");
    if (!localStorage.getItem("metamart_cart_v2")) {
      const cart = JSON.parse(localStorage.getItem("cart") || "[]");
      if (Array.isArray(cart))
        writeStorage(
          "metamart_cart_v2",
          cart.map((item) => ({
            id: String(item.id),
            name: item.name,
            price: item.price,
            image: item.image,
            quantity: item.quantity,
          })),
        );
    }
    if (!localStorage.getItem("metamart_wishlist_v2")) {
      const wishlist = JSON.parse(
        localStorage.getItem("metamart_wishlist") || "[]",
      );
      if (Array.isArray(wishlist))
        writeStorage("metamart_wishlist_v2", wishlist);
    }
    localStorage.removeItem("metamart_checkout_draft");
    localStorage.removeItem("mm_orders");
  } catch {
    /* A malformed legacy record must not prevent shopping. */
  }
}
