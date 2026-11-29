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
  total: number;
};

export function quote(hourlyRate: number, hours: number): Quote {
  const safeHours = Math.max(1, Math.floor(hours));
  const subtotal = hourlyRate * safeHours;
  const platformFee = Math.max(PLATFORM_FEE_MIN, Math.round(subtotal * PLATFORM_FEE_RATE));
  const tax = Math.round(platformFee * TAX_RATE);
  return {
    hours: safeHours,
    hourlyRate,
    subtotal,
    platformFee,
    tax,
    total: subtotal + platformFee + tax,
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
