"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { confirmRazorpayPayment, createPaymentOrder } from "@/lib/actions";
import { formatINR } from "@/lib/pricing";

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayCtor = new (opts: Record<string, unknown>) => { open: () => void };
declare global {
  interface Window { Razorpay?: RazorpayCtor }
}

export function RazorpayPay({ bookingId, total }: { bookingId: string; total: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    setBusy(true);
    setError(null);
    const order = await createPaymentOrder(bookingId);
    if ("error" in order) { setError(order.error); setBusy(false); return; }
    if (!window.Razorpay) { setError("Payment library didn't load. Please refresh."); setBusy(false); return; }
    const rzp = new window.Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: "INR",
      name: "Book My Friend",
      description: "Companion booking",
      order_id: order.orderId,
      prefill: { name: order.name, email: order.email, contact: order.phone },
      theme: { color: "#ff4d6d" },
      modal: { ondismiss: () => setBusy(false) },
      handler: async (res: RazorpayResponse) => {
        const r = await confirmRazorpayPayment({
          bookingId,
          orderId: res.razorpay_order_id,
          paymentId: res.razorpay_payment_id,
          signature: res.razorpay_signature,
        });
        if ("error" in r) setError(r.error);
        setBusy(false);
        router.refresh();
      },
    });
    rzp.open();
  }

  return (
    <div className="mt-5 rounded-2xl border border-brand/30 bg-brand-soft p-4">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <div className="font-bold">Confirmed! Pay {formatINR(total)} to lock in the slot.</div>
      <p className="mt-1 text-xs text-muted">UPI, cards, net banking and wallets via Razorpay. Full refund if your companion cancels.</p>
      {error && <p role="alert" className="mt-2 text-sm text-rose-700">{error}</p>}
      <button onClick={pay} disabled={busy} className="btn-brand mt-3">{busy ? "Opening payment…" : `Pay ${formatINR(total)}`}</button>
    </div>
  );
}
