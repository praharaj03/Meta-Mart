"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Modal from "@/components/Modal";
import { useCart } from "@/context/CartContext";
import { useAppAuth } from "@/context/AppAuthContext";
import { OrderView } from "@/types/store";
import { fetchJSON, jsonRequest } from "@/lib/client";
import { formatINR } from "@/lib/currency";
import { canCancel, canReturn } from "@/lib/order-policy";
const label = (value: string) =>
  value.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
export default function OrdersPage() {
  const { user, isLoaded } = useAppAuth();
  const { removePurchased } = useCart();
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [action, setAction] = useState<{
    order: OrderView;
    type: "cancel" | "return";
  } | null>(null);
  const [reason, setReason] = useState("");
  const [returnType, setReturnType] = useState("refund");
  const [busy, setBusy] = useState(false);
  const finished = useRef(new Set<string>());
  const refresh = useCallback(
    () =>
      fetchJSON<OrderView[]>("/api/orders")
        .then(setOrders)
        .catch((e: unknown) => {
          setError(e instanceof Error ? e.message : "Unable to load orders");
        }),
    [],
  );
  useEffect(() => {
    if (user) {
      void refresh();
    }
  }, [user, refresh]);
  useEffect(() => {
    if (!user) return;
    const id = new URLSearchParams(location.search).get("session_id");
    if (!id) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let tries = 0;
    async function verify() {
      try {
        const result = await fetchJSON<{
          paid: boolean;
          purchasedItems: { id: string; quantity: number }[];
        }>(`/api/orders/verify?session_id=${encodeURIComponent(id!)}`);
        if (stopped) return;
        if (!result.paid) {
          setNotice(
            "Your payment is being confirmed. Your cart is still saved.",
          );
          if (++tries < 8) timer = setTimeout(verify, 2500);
          return;
        }
        let previouslyHandled = finished.current.has(id!);
        try {
          previouslyHandled ||=
            sessionStorage.getItem(`metamart_verified:${id}`) === "true";
        } catch {}
        if (!previouslyHandled) {
          finished.current.add(id!);
          try {
            sessionStorage.setItem(`metamart_verified:${id}`, "true");
            sessionStorage.removeItem("metamart_checkout_draft_v2");
          } catch {}
          removePurchased(result.purchasedItems);
        }
        setNotice("Payment confirmed. Your order is being prepared.");
        window.history.replaceState({}, "", "/orders");
        void refresh();
      } catch (e) {
        if (!stopped)
          setNotice(
            e instanceof Error
              ? e.message
              : "Unable to verify payment. Your cart is still saved.",
          );
      }
    }
    void verify();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [user, removePurchased, refresh]);
  async function submit() {
    if (!action) return;
    setBusy(true);
    setError("");
    try {
      const result = await fetchJSON<{ refundPending?: boolean }>(
        "/api/orders",
        jsonRequest(
          {
            orderId: action.order.orderId,
            ...(action.type === "cancel"
              ? { cancelReason: reason }
              : { returnReason: reason, returnType }),
          },
          "PATCH",
        ),
      );
      setAction(null);
      setNotice(
        action.type === "cancel"
          ? result.refundPending
            ? "Order cancelled. Your refund is awaiting a provider retry; follow its progress below."
            : "Cancellation recorded. Refund progress appears on your order."
          : "Your request has been received.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update order");
    } finally {
      await refresh();
      setBusy(false);
    }
  }
  return (
    <>
      <Navbar />
      <main id="main-content" className="page-shell">
        <p className="eyebrow text-xs text-emerald-300">Your account</p>
        <h1 className="text-4xl font-bold mt-3 mb-8">Orders & tracking</h1>
        {notice && (
          <p role="status" className="panel p-4 text-emerald-200 mb-5">
            {notice}
          </p>
        )}
        {error && (
          <div role="alert" className="error mb-5">
            {error}{" "}
            <button
              className="underline"
              onClick={() => {
                setError("");
                void refresh();
              }}
            >
              Refresh orders
            </button>
          </div>
        )}
        {!isLoaded || (user && !orders && !error) ? (
          <p role="status">Loading your orders…</p>
        ) : !user ? (
          <Link href="/login" className="button-primary">
            Sign in to view orders
          </Link>
        ) : orders?.length === 0 ? (
          <div className="panel p-12 text-center">
            <h2 className="font-bold text-xl">No orders yet</h2>
            <Link href="/shop" className="button-primary mt-5">
              Explore the collection
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders?.map((order) => (
              <article key={order.orderId} className="panel overflow-hidden">
                <div className="p-5 sm:p-6 border-b border-[#293441] flex flex-wrap justify-between gap-4">
                  <div>
                    <h2 className="font-bold text-sm break-all">
                      {order.orderId}
                    </h2>
                    <p className="muted text-xs mt-2">
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="badge">{label(order.status)}</span>
                    <b>{formatINR(order.total)}</b>
                  </div>
                </div>
                <div className="p-5 sm:p-6 grid gap-7 md:grid-cols-2">
                  <div>
                    <ul className="space-y-3">
                      {order.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex justify-between gap-4 text-sm"
                        >
                          <Link
                            href={`/products/${item.id}`}
                            className="hover:text-emerald-300"
                          >
                            {item.name} × {item.quantity}
                          </Link>
                          <span className="shrink-0">
                            {formatINR(item.price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-5 text-sm muted">{order.address}</p>
                    <p className="mt-3 text-sm">
                      Payment:{" "}
                      {order.paymentStatus
                        ? label(order.paymentStatus)
                        : "Awaiting reconciliation"}
                    </p>
                    {order.paymentReconciliation === "legacy_test" && (
                      <p className="mt-2 text-xs muted">
                        Legacy test payment: refunds follow the original Stripe
                        amount and currency.
                      </p>
                    )}
                    {order.refundStatus && (
                      <p className="mt-2 text-sm text-emerald-300">
                        Refund: {label(order.refundStatus)}
                      </p>
                    )}
                    <div className="mt-5 flex flex-wrap gap-2">
                      <Link
                        href={`/receipt/${order.orderId}`}
                        className="button-secondary"
                      >
                        View receipt
                      </Link>
                      {canCancel(order.status) && (
                        <button
                          className="button-secondary"
                          onClick={() => {
                            setAction({ order, type: "cancel" });
                            setReason("");
                          }}
                        >
                          Cancel order
                        </button>
                      )}
                      {canReturn(order.status, order.deliveredAt) && (
                        <button
                          className="button-secondary"
                          onClick={() => {
                            setAction({ order, type: "return" });
                            setReason("");
                          }}
                        >
                          Return / replace
                        </button>
                      )}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold mb-4">Recorded updates</h3>
                    <ol className="space-y-4 border-l border-[#3b4c5e] pl-5">
                      {(order.history?.length
                        ? order.history
                        : [{ status: order.status, at: order.createdAt }]
                      ).map((event, index) => (
                        <li key={index}>
                          <p className="text-sm">{label(event.status)}</p>
                          <time className="muted text-xs">
                            {new Date(event.at).toLocaleString("en-IN")}
                          </time>
                        </li>
                      ))}
                    </ol>
                    {order.trackingUrl && (
                      <a
                        className="button-secondary mt-5"
                        href={order.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Track shipment ↗
                      </a>
                    )}
                    <p className="muted text-xs mt-5">
                      Updates appear when payment or fulfilment events are
                      recorded.
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        {action && (
          <Modal
            title={
              action.type === "cancel"
                ? "Cancel this order?"
                : "Request a return or replacement"
            }
            onClose={() => {
              if (!busy) setAction(null);
            }}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <p className="text-sm muted mb-5">
                {action.type === "cancel"
                  ? "Captured payments are refunded to the original payment method. Bank processing times vary."
                  : "Available within 30 days of recorded delivery. Our team will arrange the next steps."}
              </p>
              {action.type === "return" && (
                <label className="field-label">
                  Request type
                  <select
                    value={returnType}
                    onChange={(e) => setReturnType(e.target.value)}
                    className="field mt-2 mb-4"
                  >
                    <option value="refund">Return & refund</option>
                    <option value="replacement">Replacement</option>
                  </select>
                </label>
              )}
              <label htmlFor="order-reason" className="field-label">
                Reason
              </label>
              <textarea
                id="order-reason"
                required
                minLength={3}
                maxLength={1000}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="field min-h-28"
              />
              {error && (
                <p role="alert" className="error text-sm mt-3">
                  {error}
                </p>
              )}
              <button disabled={busy} className="button-primary w-full mt-5">
                {busy ? "Submitting…" : "Confirm request"}
              </button>
            </form>
          </Modal>
        )}
      </main>
      <Footer />
    </>
  );
}
