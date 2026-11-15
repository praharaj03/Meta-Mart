import { Quote } from "@/types/store";
import { formatINR } from "@/lib/currency";
export default function OrderSummary({ quote }: { quote: Quote }) {
  return (
    <dl className="space-y-3 text-sm">
      <div className="flex justify-between gap-4">
        <dt className="muted">Items · tax included</dt>
        <dd>{formatINR(quote.subtotal)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="muted">Delivery</dt>
        <dd>{quote.shipping ? formatINR(quote.shipping) : "Free"}</dd>
      </div>
      {quote.discount > 0 && (
        <div className="flex justify-between gap-4 text-emerald-300">
          <dt>Discount · {quote.couponCode}</dt>
          <dd>−{formatINR(quote.discount)}</dd>
        </div>
      )}
      <div className="flex justify-between gap-4 border-t border-[#293441] pt-4 text-xl font-bold">
        <dt>Total</dt>
        <dd>{formatINR(quote.total)}</dd>
      </div>
      <p className="muted text-xs">
        All amounts in INR. Applicable taxes included.
      </p>
    </dl>
  );
}
