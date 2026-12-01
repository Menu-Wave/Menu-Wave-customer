import { readFixture } from "./rehearsal-client";

export interface Restaurant {
  id: number;
  name: string;
  slug: string;
  currency: string;
  table_count: number;
  order_code_prefix: string;
  is_active: boolean;
  logo_url: string | null;
}

// Customers are anonymous — RLS does NOT auto-scope anon queries to a single
// restaurant the way it does for logged-in staff. Every query in this app
// must explicitly filter by the resolved restaurant_id.
export async function resolveRestaurant(slug: string): Promise<Restaurant | null> {
  try {
    return await readFixture<Restaurant>("restaurant", slug);
  } catch {
    return null;
  }
}

export const formatCurrency = (n: number, currency = "NGN") => {
  const code = String(currency || "NGN").toUpperCase();
  const symbols: Record<string, string> = {
    NGN: "₦",
    GHS: "GH₵",
    USD: "$",
    GBP: "£",
    EUR: "€",
    KES: "KSh ",
    ZAR: "R",
  };
  const symbol = symbols[code] ?? `${code} `;
  return `${symbol}${Number(n).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};
