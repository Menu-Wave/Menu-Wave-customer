const path = "/_menu-wave/pilot";
const securityHeaders = {
  "cache-control": "private, no-store",
  "vary": "Authorization",
  "x-robots-tag": "noindex, nofollow",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
};

function reply(status, headers = {}) {
  return new Response(null, { status, headers: { ...securityHeaders, ...headers } });
}

function getSettings(env) {
  if (env.GAMING_PILOT_ENABLED !== "true") return null;
  const host = env.GAMING_PILOT_HOSTNAME;
  const id = env.GAMING_PILOT_CONFIG_ID;
  const token = env.GAMING_PILOT_CONFIG_READ_TOKEN;
  if (!host || !/^[a-z0-9.-]+$/.test(host) || !/^ecfg_[a-zA-Z0-9_]+$/.test(id ?? "") ||
      typeof token !== "string" || !token) return null;
  return { host, id, token };
}

async function readConfig(settings, fetchConfig) {
  const url = new URL(`https://global-config.vercel.com/${settings.id}/items`);
  url.searchParams.set("token", settings.token);
  const result = await fetchConfig(url, {
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(2000),
  });
  if (!result.ok) return null;
  const body = await result.text();
  if (body.length > 64000) return null;
  const { gamingPilot } = JSON.parse(body);
  return gamingPilot?.enabled === true && Array.isArray(gamingPilot.testers) &&
    gamingPilot.testers.length <= 100 ? gamingPilot : null;
}

function credentials(request) {
  const header = request.headers.get("authorization") ?? "";
  const encoded = /^Basic ([\w+/=]{1,240})$/i.exec(header)?.[1];
  if (!encoded) return null;
  const value = atob(encoded);
  return /^[a-z0-9_-]{2,40}:[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
}

async function isAllowed(value, testers, now) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  const user = value.split(":", 1)[0];
  for (const tester of testers) {
    if (tester?.id !== user || !Number.isFinite(tester.expiresAt) || tester.expiresAt <= now ||
        !/^[a-f0-9]{64}$/.test(tester.digest ?? "")) continue;
    let diff = 0;
    for (let i = 0; i < 32; i++) diff |= bytes[i] ^ parseInt(tester.digest.slice(i * 2, i * 2 + 2), 16);
    if (!diff) return true;
  }
  return false;
}

const productionAssets = () => import("./gaming-pilot-assets.generated.mjs").then(m => m.default);

export async function handleGamingPilot(request, env, {
  fetchConfig = fetch, loadAssets = productionAssets, now = Date.now, allowLoopback = false,
} = {}) {
  try {
    if (request.method !== "GET" && request.method !== "HEAD") return reply(404);
    const url = new URL(request.url);
    const settings = getSettings(env);
    const local = allowLoopback && url.hostname === "127.0.0.1";
    if (!settings || url.hostname !== settings.host || (url.protocol !== "https:" && !local)) return reply(404);
    const config = await readConfig(settings, fetchConfig);
    if (!config) return reply(404);

    if (url.pathname === path) return reply(308, { location: path + "/" });
    const entry = url.pathname === path + "/";
    const value = credentials(request);
    if (!value || !await isAllowed(value, config.testers, now())) {
      // A revoked heartbeat must never trigger a native password prompt.
      return entry ? reply(401, { "www-authenticate": 'Basic realm="Menu-Wave gaming pilot", charset="UTF-8"' }) : reply(404);
    }
    if (url.pathname === path + "/status") return reply(204);

    const file = entry ? "index.html" : url.pathname.slice(path.length + 1);
    const assets = await loadAssets();
    if (!Object.hasOwn(assets, file)) return reply(404);
    const { type, body } = assets[file];
    const csp = [
      "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' data:",
      "worker-src 'self'", `connect-src ${url.origin}${path}/status`,
      "frame-ancestors 'none'", "base-uri 'none'", "form-action 'none'",
    ].join("; ");
    return new Response(request.method === "HEAD" ? null : Uint8Array.from(atob(body), c => c.charCodeAt(0)), {
      headers: { ...securityHeaders, "content-type": type, "content-security-policy": csp },
    });
  } catch {
    // Fail closed and avoid logging read tokens, HTTP authorization or tester data.
    return reply(404);
  }
}
