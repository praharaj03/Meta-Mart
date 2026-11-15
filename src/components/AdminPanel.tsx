"use client";
import { useState } from "react";
import { ProductView, OrderView } from "@/types/store";
import { fetchJSON, jsonRequest } from "@/lib/client";
import { formatINR } from "@/lib/currency";
export default function AdminPanel({
  products,
  orders,
}: {
  products: ProductView[];
  orders: OrderView[];
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function update(url: string, body: unknown) {
    setBusy(true);
    setMessage("");
    try {
      await fetchJSON(url, jsonRequest(body, "PATCH"));
      setMessage("Saved. Refresh this page to see the latest records.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Unable to save");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-10">
      {message && (
        <p role="status" className="panel p-4">
          {message}
        </p>
      )}
      <section>
        <h2 className="text-2xl font-bold mb-5">Stock levels</h2>
        <p className="muted text-sm mb-5">
          Enter available sellable stock. Existing products without counts
          retain untracked availability until a count is set.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => (
            <form
              className="panel p-5"
              key={p._id}
              onSubmit={(e) => {
                e.preventDefault();
                void update(`/api/admin/products/${p._id}`, {
                  stock: Number(new FormData(e.currentTarget).get("stock")),
                });
              }}
            >
              <h3 className="font-bold">{p.name}</h3>
              <p className="muted text-sm my-3">
                {formatINR(p.price)} ·{" "}
                {p.stock == null ? "Stock not tracked" : `${p.stock} available`}
              </p>
              <label className="field-label" htmlFor={`stock-${p._id}`}>
                Available stock
              </label>
              <div className="flex gap-2">
                <input
                  id={`stock-${p._id}`}
                  className="field flex-1"
                  name="stock"
                  type="number"
                  required
                  min="0"
                  max="1000000"
                  step="1"
                  defaultValue={p.stock ?? ""}
                />
                <button className="button-secondary" disabled={busy}>
                  Save
                </button>
              </div>
            </form>
          ))}
        </div>
      </section>
      <section>
        <h2 className="text-2xl font-bold mb-5">Fulfilment updates</h2>
        <div className="space-y-4">
          {orders.map((o) => (
            <form
              key={o.orderId}
              className="panel p-5"
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                void update(`/api/orders/${o.orderId}/fulfillment`, {
                  status: data.get("status"),
                  trackingUrl: data.get("trackingUrl"),
                });
              }}
            >
              <h3 className="font-bold break-all">{o.orderId}</h3>
              <p className="muted text-sm my-3">
                {o.userName} · {formatINR(o.total)} ·{" "}
                {o.status.replaceAll("_", " ")} · Payment:{" "}
                {o.paymentStatus || "unverified"}
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-sm">
                  Next status
                  <select name="status" className="field mt-2" defaultValue="">
                    <option value="" disabled>
                      Choose update
                    </option>
                    {[
                      "shipped",
                      "out_for_delivery",
                      "delivered",
                      "pickup_scheduled",
                      "returned",
                      "replacement_shipped",
                      "refunded",
                    ].map((s) => (
                      <option value={s} key={s}>
                        {s.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm">
                  Tracking URL (optional)
                  <input
                    name="trackingUrl"
                    type="url"
                    className="field mt-2"
                    placeholder="https://carrier.example/track"
                    maxLength={500}
                  />
                </label>
                <button disabled={busy} className="button-primary self-end">
                  Record update
                </button>
              </div>
            </form>
          ))}
        </div>
      </section>
    </div>
  );
}
