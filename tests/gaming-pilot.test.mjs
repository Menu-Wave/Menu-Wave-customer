import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { handleGamingPilot } from "../src/lib/gaming-pilot.mjs";

const origin = "https://customer.test";
const path = "/_menu-wave/pilot/";
const settings = {
  GAMING_PILOT_ENABLED: "true",
  GAMING_PILOT_HOSTNAME: "customer.test",
  GAMING_PILOT_CONFIG_ID: "ecfg_fixture",
  GAMING_PILOT_CONFIG_READ_TOKEN: "fixture-read-token",
};
const tester = `test-account:${"a".repeat(43)}`;
const credentials = `Basic ${Buffer.from(tester).toString("base64")}`;
const record = {
  id: "test-account",
  digest: createHash("sha256").update(tester).digest("hex"),
  expiresAt: 1001,
};

function dependencies(testers = [record], enabled = true) {
  return {
    now: () => 1000,
    fetchConfig: async (url, options) => {
      assert.equal(url.origin, "https://global-config.vercel.com");
      assert.equal(url.pathname, "/ecfg_fixture/items");
      assert.equal(options.redirect, "error");
      assert.equal(options.cache, "no-store");
      return Response.json({ gamingPilot: { enabled, testers } });
    },
    loadAssets: async () => ({
      "index.html": { type: "text/html", body: "aHVi" },
      "assets/game.js": { type: "text/javascript", body: "YWJj" },
    }),
  };
}
function request(file = "", authorization = credentials, base = origin) {
  return new Request(base + path + file, { headers: { authorization } });
}

test("unset and wrong-host configurations fail closed before fetch or asset load", async () => {
  const fail = () => assert.fail("unexpected dependency");
  for (const [req, env] of [[request(), {}], [request("", credentials, "https://other.test"), settings],
    [request("", credentials, "http://customer.test"), settings]]) {
    assert.equal((await handleGamingPilot(req, env, { fetchConfig: fail, loadAssets: fail })).status, 404);
  }
});

test("only valid unexpired tester credentials reach HTML, chunks and status", async () => {
  const deps = dependencies();
  const html = await handleGamingPilot(request(), settings, deps);
  assert.equal(html.status, 200);
  assert.equal(await html.text(), "hub");
  assert.match(html.headers.get("cache-control"), /no-store/);
  assert.match(html.headers.get("content-security-policy"), /connect-src https:\/\/customer.test\/_menu-wave\/pilot\/status/);
  assert.equal((await handleGamingPilot(request("assets/game.js"), settings, deps)).status, 200);
  assert.equal((await handleGamingPilot(request("status"), settings, deps)).status, 204);
  assert.equal((await handleGamingPilot(request("", ""), settings, deps)).status, 401);
  assert.equal((await handleGamingPilot(request("assets/game.js", "Basic eA=="), settings, deps)).status, 404);
  assert.equal((await handleGamingPilot(request("status"), settings, dependencies([{ ...record, expiresAt: 1000 }]))).status, 404);
  assert.equal((await handleGamingPilot(request("status"), settings, dependencies([{ ...record, digest: "1".repeat(64) }]))).status, 404);
  assert.equal((await handleGamingPilot(request("status"), settings, dependencies([]))).status, 404);
});

test("runtime switch, malformed data and unavailable store immediately deny new requests", async () => {
  const responses = [
    dependencies([record], false),
    { fetchConfig: () => { throw new Error("test timeout"); } },
    { fetchConfig: () => new Response("not json") },
    { fetchConfig: () => Response.json({}, { status: 403 }) },
  ];
  for (const deps of responses) {
    assert.equal((await handleGamingPilot(request("status"), settings, deps)).status, 404);
    assert.equal((await handleGamingPilot(request("assets/game.js"), settings, deps)).status, 404);
  }
});
