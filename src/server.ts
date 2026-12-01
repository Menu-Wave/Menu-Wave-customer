import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { rehearsalHeaders, serveFixture } from "./lib/rehearsal-server.mjs";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!body.includes('"unhandled":true') || !body.includes('"message":"HTTPError"')) {
    return response;
  }

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const runtimeEnv = typeof process === "undefined" ? {} : process.env;
    const platformEnv = typeof env === "object" && env !== null ? env : {};
    const settings = { ...runtimeEnv, ...platformEnv };
    if (settings.CUSTOMER_REHEARSAL !== "synthetic-only") {
      return rehearsalHeaders(new Response("Synthetic rehearsal disabled", { status: 404 }));
    }
    try {
      const pathname = new URL(request.url).pathname;
      if (pathname === "/_menu-wave/pilot" || pathname.startsWith("/_menu-wave/pilot/")) {
        const { handleGamingPilot } = await import("./lib/gaming-pilot.mjs");
        return rehearsalHeaders(await handleGamingPilot(request, settings));
      }
      const fixture = await serveFixture(request);
      if (fixture) return rehearsalHeaders(fixture);
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return rehearsalHeaders(await normalizeCatastrophicSsrResponse(response));
    } catch (error) {
      console.error(error);
      return rehearsalHeaders(new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      }));
    }
  },
};
