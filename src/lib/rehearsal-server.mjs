const prefix = "/_rehearsal/api/";
const restaurant = {
  id: 812, name: "Synthetic Bistro", slug: "synthetic-menu", currency: "NGN",
  table_count: 8, order_code_prefix: "TST", is_active: true, logo_url: null,
};
const category = { id: 1, name: "Lunch", display_order: 0 };
const menu = [
  { id: 42, name: "Test Bowl", price: 2100, category: "Lunch", image_url: "/menu-wave-logo.png", is_available: true },
  { id: 43, name: "Test Plate", price: 3100, category: "Lunch", image_url: "/menu-wave-logo.png", is_available: true },
];
const reply = (data, status = 200) => Response.json(data, { status });

export async function serveFixture(request) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith(prefix)) return null;
  const endpoint = url.pathname.slice(prefix.length);
  const value = url.searchParams.get("value");
  if (request.method === "GET") {
    if (endpoint === "restaurant" && value === restaurant.slug) return reply(restaurant);
    if (endpoint === "categories" && value === String(restaurant.id)) return reply([category]);
    if (endpoint === "menu" && value === String(restaurant.id)) return reply(menu);
    return reply({ error: "Synthetic fixture not found" }, 404);
  }
  if (request.method !== "POST" || request.headers.get("origin") !== url.origin ||
      !request.headers.get("content-type")?.startsWith("application/json")) {
    return reply({ error: "Synthetic fixture not found" }, 404);
  }
  const bytes = await request.text();
  if (bytes.length > 8192) return reply({ error: "Fixture request too large" }, 413);
  let body;
  try { body = JSON.parse(bytes); } catch { return reply({ error: "Invalid JSON" }, 400); }
  if (!body || typeof body !== "object") return reply({ error: "Invalid fixture" }, 400);

  // The fixture token encodes only its synthetic start time. Nothing is stored or sent externally.
  if (endpoint === "track-order") {
    const start = /^fixture-(\d{13})$/.exec(body.token ?? "")?.[1];
    const elapsed = Date.now() - Number(start);
    if (!(elapsed >= 0 && elapsed < 3_600_000)) return reply({ error: "Unknown fixture order" }, 404);
    return reply({ status: elapsed < 3500 ? "preparing" : elapsed < 9000 ? "ready" : "done" });
  }
  const table = body.table_number ?? body.tableNumber;
  if (body.restaurantSlug !== restaurant.slug || !Number.isInteger(table) || table < 1 || table > 8) {
    return reply({ error: "Use the synthetic restaurant and a table from 1 to 8" }, 400);
  }
  if (endpoint === "request-service" && ["waiter", "water", "bill", "cutlery", "other"].includes(body.requestType)) {
    return reply({ message: "Synthetic waiter request received" });
  }
  if (endpoint === "checkout" && Array.isArray(body.order) && body.order.length > 0 && body.order.length <= menu.length &&
      body.order.every(line => menu.some(item => item.id === line?.menuItemId) &&
        Number.isInteger(line.quantity) && line.quantity > 0 && line.quantity <= 50)) {
    return reply({ trackingToken: `fixture-${Date.now()}`, public_code: "TST-0001" });
  }
  return reply({ error: "Unknown synthetic request" }, 404);
}

export function rehearsalHeaders(response) {
  const headers = new Headers(response.headers);
  if (!headers.has("content-security-policy")) {
    headers.set("content-security-policy", "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; worker-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  }
  headers.set("cache-control", "private, no-store");
  headers.set("referrer-policy", "no-referrer");
  headers.set("x-robots-tag", "noindex, nofollow");
  return new Response(response.body, { status: response.status, headers });
}
