import assert from "node:assert/strict";
import test from "node:test";
import { rehearsalHeaders, serveFixture } from "../src/lib/rehearsal-server.mjs";

const origin = "https://rehearsal.test";
const api = (endpoint, options) => new Request(origin + "/_rehearsal/api/" + endpoint, options);
const post = (endpoint, body, source = origin) => api(endpoint, {
  method: "POST",
  headers: { origin: source, "content-type": "application/json" },
  body: JSON.stringify(body),
});

test("fixtures are limited to the explicit synthetic restaurant and menu", async () => {
  const restaurant = await serveFixture(api("restaurant?value=synthetic-menu"));
  assert.equal((await restaurant.json()).id, 812);
  for (const path of ["restaurant?value=real", "menu?value=1", "categories?value=1", "unknown"]) {
    assert.equal((await serveFixture(api(path))).status, 404);
  }
});

test("checkout, tracking and waiter requests stay in deterministic fixtures", async () => {
  const scope = { restaurantSlug: "synthetic-menu", table_number: 4 };
  const checkout = await serveFixture(post("checkout", { ...scope, order: [{ menuItemId: 42, quantity: 2 }] }));
  const order = await checkout.json();
  assert.equal(order.public_code, "TST-0001");
  assert.equal((await (await serveFixture(post("track-order", { token: order.trackingToken }))).json()).status, "preparing");
  assert.equal((await serveFixture(post("track-order", { token: "real-order" }))).status, 404);
  assert.equal((await serveFixture(post("request-service", { ...scope, requestType: "waiter" }))).status, 200);
  assert.equal((await serveFixture(post("request-service", { ...scope, requestType: "waiter" }, "https://other.test"))).status, 404);
});

test("same-origin policy blocks external connections and preserves the stricter pilot policy", () => {
  const normal = rehearsalHeaders(new Response());
  assert.match(normal.headers.get("content-security-policy"), /connect-src 'self'/);
  assert.equal(normal.headers.get("cache-control"), "private, no-store");
  const game = rehearsalHeaders(new Response(null, { headers: { "content-security-policy": "connect-src 'none'" } }));
  assert.equal(game.headers.get("content-security-policy"), "connect-src 'none'");
});
