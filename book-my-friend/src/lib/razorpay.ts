import { createHmac, timingSafeEqual } from "node:crypto";
import Razorpay from "razorpay";

export function razorpayEnabled() {
  return !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function razorpayKeyId() {
  return process.env.RAZORPAY_KEY_ID ?? "";
}

function client() {
  return new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID!, key_secret: process.env.RAZORPAY_KEY_SECRET! });
}

/** Creates a Razorpay order for a booking. Amount is in rupees. */
export async function createOrder(bookingId: string, amountRupees: number) {
  const order = await client().orders.create({
    amount: Math.round(amountRupees * 100),
    currency: "INR",
    receipt: bookingId,
    notes: { bookingId },
  });
  return order.id as string;
}

/** Verifies the checkout signature Razorpay returns to the browser. */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string) {
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Full refund of a captured payment. Best effort: errors are logged, not thrown. */
export async function refundPayment(paymentId: string) {
  try {
    await client().payments.refund(paymentId, { speed: "optimum" });
    return true;
  } catch (e) {
    console.error("[razorpay] refund failed", paymentId, e);
    return false;
  }
}
