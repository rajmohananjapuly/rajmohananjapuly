import { formatINR, type Quote } from "@/lib/pricing";

export function PriceBreakdown({ q }: { q: Quote }) {
  return (
    <dl className="space-y-1.5 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted">
          {formatINR(q.hourlyRate)} × {q.hours} hr{q.hours > 1 ? "s" : ""}
        </dt>
        <dd>{formatINR(q.subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-muted">Platform &amp; safety fee</dt>
        <dd>{formatINR(q.platformFee)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-muted">GST on fee (18%)</dt>
        <dd>{formatINR(q.tax)}</dd>
      </div>
      {q.discount > 0 && (
        <div className="flex justify-between text-monsoon">
          <dt>Offer {q.promoCode}</dt>
          <dd>− {formatINR(q.discount)}</dd>
        </div>
      )}
      <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
        <dt>Total</dt>
        <dd>{formatINR(q.total)}</dd>
      </div>
    </dl>
  );
}
