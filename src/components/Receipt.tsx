"use client";
import { useState } from "react";
import { OrderView } from "@/types/store";
import { formatINR } from "@/lib/currency";
export default function Receipt({ order }: { order: OrderView }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <section className="panel p-6 sm:p-8 max-w-2xl mx-auto">
      <p className="eyebrow text-xs text-emerald-300">Your receipt</p>
      <h1 className="text-2xl font-bold mt-3 break-all">{order.orderId}</h1>
      <p className="muted mt-4">
        {order.userName}
        <br />
        {order.address}
      </p>
      <p className="mt-4 text-sm">
        Payment:{" "}
        {(order.paymentStatus || "awaiting reconciliation").replaceAll(
          "_",
          " ",
        )}
      </p>
      <ul className="border-y border-[#293441] my-6 py-5 space-y-4">
        {order.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-5 text-sm">
            <span>
              {item.name} × {item.quantity}
            </span>
            <span className="shrink-0">
              {formatINR(item.price * item.quantity)}
            </span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between text-xl font-bold">
        <span>Total</span>
        <span>{formatINR(order.total)}</span>
      </p>
      <p className="muted text-xs mt-3">INR · Applicable taxes included</p>
      <button
        className="button-primary mt-6"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const { downloadReceipt } = await import("@/utils/generateReceipt");
            downloadReceipt(order);
          } catch {
            setError("Unable to generate the PDF. Please retry.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Preparing…" : "Download PDF receipt"}
      </button>
      {error && (
        <p role="alert" className="error mt-4">
          {error}
        </p>
      )}
    </section>
  );
}
