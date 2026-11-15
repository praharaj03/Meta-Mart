"use client";
import { createContext, useContext, useCallback, ReactNode } from "react";
import { useBrowserStorage, useHydrated } from "./useBrowserStorage";
import { CartItem } from "@/types/store";
import { MAX_QUANTITY } from "@/lib/store";
const validItem = (value: unknown): value is CartItem => {
  const v = value as CartItem | null;
  return (
    !!v &&
    typeof v.id === "string" &&
    typeof v.name === "string" &&
    typeof v.image === "string" &&
    Number.isFinite(v.price) &&
    v.price >= 0 &&
    Number.isInteger(v.quantity) &&
    v.quantity > 0 &&
    v.quantity <= MAX_QUANTITY
  );
};
interface CartState {
  items: CartItem[];
  hydrated: boolean;
  addToCart: (item: Omit<CartItem, "quantity">) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  removePurchased: (items: { id: string; quantity: number }[]) => void;
  restoreItems: (requested: CartItem[], restored: CartItem[]) => void;
}
const CartContext = createContext<CartState | null>(null);
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, update] = useBrowserStorage("metamart_cart_v2", validItem);
  const hydrated = useHydrated();
  const addToCart = useCallback(
    (item: Omit<CartItem, "quantity">) => {
      update((prev) => {
        const existing = prev.find((i) => i.id === item.id);
        return existing
          ? prev.map((i) =>
              i.id === item.id
                ? { ...i, quantity: Math.min(MAX_QUANTITY, i.quantity + 1) }
                : i,
            )
          : [...prev, { ...item, quantity: 1 }];
      });
    },
    [update],
  );
  const updateQuantity = useCallback(
    (id: string, quantity: number) => {
      if (!Number.isInteger(quantity) || quantity > MAX_QUANTITY) return;
      update((prev) =>
        quantity <= 0
          ? prev.filter((i) => i.id !== id)
          : prev.map((i) => (i.id === id ? { ...i, quantity } : i)),
      );
    },
    [update],
  );
  const removeItem = useCallback(
    (id: string) => update((prev) => prev.filter((i) => i.id !== id)),
    [update],
  );
  const clearCart = useCallback(() => update(() => []), [update]);
  const restoreItems = useCallback(
    (requested: CartItem[], restored: CartItem[]) =>
      update((current) => {
        // A delayed response must never overwrite edits made while it was in flight.
        if (
          current.length !== requested.length ||
          current.some(
            (item, index) =>
              item.id !== requested[index].id ||
              item.quantity !== requested[index].quantity ||
              item.name !== requested[index].name ||
              item.image !== requested[index].image ||
              item.price !== requested[index].price,
          )
        )
          return current;
        return restored.map(({ id, name, image, price, quantity }) => ({
          id,
          name,
          image,
          price,
          quantity,
        }));
      }),
    [update],
  );
  const removePurchased = useCallback(
    (purchased: { id: string; quantity: number }[]) =>
      update((prev) =>
        prev
          .map((item) => ({
            ...item,
            quantity:
              item.quantity -
              (purchased.find((p) => p.id === item.id)?.quantity || 0),
          }))
          .filter((item) => item.quantity > 0),
      ),
    [update],
  );
  return (
    <CartContext.Provider
      value={{
        items,
        hydrated,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        removePurchased,
        restoreItems,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("CartProvider is missing");
  return value;
}
