"use client";
import { createContext, useContext, ReactNode } from "react";
import { useBrowserStorage } from "./useBrowserStorage";
import { ProductView } from "@/types/store";
export type WishlistItem = Omit<ProductView, "_id"> & { id: string };
const validItem = (value: unknown): value is WishlistItem => {
  const v = value as WishlistItem | null;
  return (
    !!v &&
    typeof v.id === "string" &&
    typeof v.name === "string" &&
    typeof v.image === "string" &&
    Number.isFinite(v.price)
  );
};
interface WishlistState {
  items: WishlistItem[];
  toggle: (item: WishlistItem) => void;
  has: (id: string) => boolean;
  clear: () => void;
}
const Context = createContext<WishlistState | null>(null);
export function WishlistProvider({ children }: { children: ReactNode }) {
  const [items, update] = useBrowserStorage("metamart_wishlist_v2", validItem);
  return (
    <Context.Provider
      value={{
        items,
        toggle: (item) =>
          update((prev) =>
            prev.some((i) => i.id === item.id)
              ? prev.filter((i) => i.id !== item.id)
              : [...prev, item],
          ),
        has: (id) => items.some((i) => i.id === id),
        clear: () => update(() => []),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useWishlist() {
  const value = useContext(Context);
  if (!value) throw new Error("WishlistProvider is missing");
  return value;
}
