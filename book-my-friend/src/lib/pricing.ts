/**
 * Pricing model (mirrors home-services marketplaces):
 *   subtotal     = hourly rate × hours
 *   platform fee = 10% of subtotal, minimum ₹49
 *   tax          = 18% GST on the platform fee only
 *   total        = subtotal + platform fee + tax
 * All amounts are whole rupees.
 */
export const PLATFORM_FEE_RATE = 0.1;
export const PLATFORM_FEE_MIN = 49;
export const TAX_RATE = 0.18;

export type Quote = {
  hours: number;
  hourlyRate: number;
  subtotal: number;
  platformFee: number;
  tax: number;
  discount: number;
  promoCode: string | null;
  total: number;
};

/** Offers. FIRST100: ₹100 off a customer's first booking. */
export const PROMOS: Record<string, { amount: number; label: string; firstBookingOnly: boolean }> = {
  FIRST100: { amount: 100, label: "₹100 off your first booking", firstBookingOnly: true },
};

export function quote(hourlyRate: number, hours: number, promoCode?: string | null): Quote {
  const safeHours = Math.max(1, Math.floor(hours));
  const subtotal = hourlyRate * safeHours;
  const platformFee = Math.max(PLATFORM_FEE_MIN, Math.round(subtotal * PLATFORM_FEE_RATE));
  const tax = Math.round(platformFee * TAX_RATE);
  const code = promoCode?.trim().toUpperCase() || null;
  const promo = code ? PROMOS[code] : undefined;
  const discount = promo ? Math.min(promo.amount, subtotal) : 0;
  return {
    hours: safeHours,
    hourlyRate,
    subtotal,
    platformFee,
    tax,
    discount,
    promoCode: promo ? code : null,
    total: subtotal + platformFee + tax - discount,
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
