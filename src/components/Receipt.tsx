"use client";

import { useState } from "react";
import Link from "next/link";
import {
  FiCheckCircle,
  FiDownload,
  FiFileText,
  FiPrinter,
} from "react-icons/fi";
import type { OrderView } from "@/types/store";
import { formatINR } from "@/lib/currency";
import {
  formatReceiptDate,
  formatReceiptStatus,
  getReceiptPayment,
} from "@/lib/receipt";
import { SUPPORT_EMAIL } from "@/lib/store";
import ReceiptPrinter from "./ReceiptPrinter";
import "./receipt.css";

export default function Receipt({ order }: { order: OrderView }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const payment = getReceiptPayment(order.paymentStatus);
  const itemCount = order.items.reduce(
    (count, item) => count + item.quantity,
    0,
  );

  async function download() {
    setBusy(true);
    setError("");
    try {
      const { downloadReceipt } = await import("@/utils/generateReceipt");
      downloadReceipt(order);
    } catch {
      setError("Unable to generate the PDF. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="receipt-shell">
      <div className="receipt-toolbar">
        <nav aria-label="Receipt navigation" className="receipt-breadcrumb">
          <Link href="/orders">Your orders</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Receipt</span>
        </nav>
        <div className="receipt-actions">
          <button
            type="button"
            className="receipt-print"
            onClick={() => window.print()}
          >
            <FiPrinter aria-hidden="true" />
            Print receipt
          </button>
          <button
            type="button"
            className="receipt-download"
            disabled={busy}
            aria-busy={busy}
            onClick={download}
          >
            <FiDownload aria-hidden="true" />
            {busy ? "Preparing PDF…" : "Download PDF"}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="receipt-error">
          {error}
        </p>
      )}

      <ReceiptPrinter key={order.orderId}>
        <article className="receipt-document" aria-labelledby="receipt-title">
          <header className="receipt-brand-row">
            <div>
              <p className="receipt-wordmark">
                Meta<span>Mart</span>
                <span className="receipt-brand-dot">.</span>
              </p>
              <p className="receipt-tagline">
                Everyday essentials, considered.
              </p>
            </div>
            <div className="receipt-document-label">
              <FiFileText aria-hidden="true" />
              <span>Order receipt</span>
            </div>
          </header>

          <div className="receipt-intro">
            <div>
              <h1 id="receipt-title">Order receipt</h1>
              <p>Thank you for shopping with MetaMart.</p>
            </div>
            <span
              className={`receipt-payment receipt-payment--${payment.tone}`}
            >
              {payment.tone === "success" && (
                <FiCheckCircle aria-hidden="true" />
              )}
              {payment.label}
            </span>
          </div>

          <dl className="receipt-meta">
            <div>
              <dt>Order number</dt>
              <dd className="receipt-reference">{order.orderId}</dd>
            </div>
            <div>
              <dt>Order date</dt>
              <dd>{formatReceiptDate(order.createdAt)}</dd>
            </div>
            <div>
              <dt>Order status</dt>
              <dd>{formatReceiptStatus(order.status)}</dd>
            </div>
          </dl>

          <div className="receipt-details">
            <section aria-labelledby="receipt-delivery-title">
              <h2 id="receipt-delivery-title" className="receipt-label">
                Deliver to
              </h2>
              <p className="receipt-customer">{order.userName || "Customer"}</p>
              <p className="receipt-email">{order.userEmail}</p>
              <p className="receipt-address">{order.address}</p>
            </section>
            <section aria-labelledby="receipt-payment-title">
              <h2 id="receipt-payment-title" className="receipt-label">
                Payment details
              </h2>
              <dl className="receipt-payment-details">
                <div>
                  <dt>Status</dt>
                  <dd>{payment.label}</dd>
                </div>
                <div>
                  <dt>Currency</dt>
                  <dd>Indian rupees (INR)</dd>
                </div>
                {order.refundStatus && (
                  <div>
                    <dt>Refund</dt>
                    <dd>{formatReceiptStatus(order.refundStatus)}</dd>
                  </div>
                )}
              </dl>
            </section>
          </div>

          <div className="receipt-items-heading">
            <h2>Order details</h2>
            <span>
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </span>
          </div>
          <div className="receipt-table-wrap">
            <table className="receipt-table">
              <caption className="receipt-sr-only">
                Items in order {order.orderId}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  <th scope="col" className="receipt-quantity">
                    Qty
                  </th>
                  <th scope="col" className="receipt-unit-price">
                    Unit price
                  </th>
                  <th scope="col" className="receipt-amount">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <th scope="row">
                      <span className="receipt-item-name">{item.name}</span>
                      <span className="receipt-mobile-price">
                        {formatINR(item.price)} each
                      </span>
                    </th>
                    <td className="receipt-quantity">{item.quantity}</td>
                    <td className="receipt-unit-price">
                      {formatINR(item.price)}
                    </td>
                    <td className="receipt-amount">
                      {formatINR(item.price * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="receipt-summary">
            <p className="receipt-tax-note">
              All amounts are in Indian rupees.
              <br />
              Applicable taxes are included in item prices.
            </p>
            <dl className="receipt-totals">
              {order.subtotal != null && (
                <div>
                  <dt>Subtotal</dt>
                  <dd>{formatINR(order.subtotal)}</dd>
                </div>
              )}
              {order.shipping != null && (
                <div>
                  <dt>Delivery</dt>
                  <dd>
                    {order.shipping === 0 ? "Free" : formatINR(order.shipping)}
                  </dd>
                </div>
              )}
              {!!order.couponDiscount && (
                <div className="receipt-discount">
                  <dt>Discount</dt>
                  <dd>−{formatINR(order.couponDiscount)}</dd>
                </div>
              )}
              <div className="receipt-grand-total">
                <dt>Order total</dt>
                <dd>{formatINR(order.total)}</dd>
              </div>
            </dl>
          </div>

          <footer className="receipt-document-footer">
            <div>
              <p>Good things, delivered.</p>
              <span>Keep this receipt for your records.</span>
            </div>
            <div className="receipt-support">
              <span>Need a hand with your order?</span>
              <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
            </div>
          </footer>
        </article>
      </ReceiptPrinter>
    </div>
  );
}
