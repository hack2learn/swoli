import type { APIContext, MiddlewareNext } from "astro";
import { describe, expect, it, vi } from "vitest";
import { onRequest } from "./middleware.ts";

vi.mock("astro:middleware", () => ({ defineMiddleware: (fn: unknown) => fn }));

function run(url: string, headers: Record<string, string> = {}) {
  const next = vi.fn<MiddlewareNext>(
    async () => new Response("page", { status: 200 }),
  );
  const context = {
    url: new URL(url, "https://www.soberwayoflife.org"),
    request: new Request(new URL(url, "https://www.soberwayoflife.org"), {
      headers,
    }),
    cookies: { get: () => undefined },
    locals: {} as Record<string, unknown>,
  };
  // Partial APIContext: only the fields the middleware reads.
  const response = onRequest(context as unknown as APIContext, next);
  // The handler always returns a Response on these paths; the void branch is for pass-through.
  return { next, response: response as Promise<Response> };
}

describe("onRequest language routing", () => {
  it("serves English at the bare path without a Location header", async () => {
    const { next, response } = run("/", { "accept-language": "en-US" });
    const res = await response;
    expect(next).toHaveBeenCalledWith("/en/");
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });

  it("redirects /en/ paths to the bare path", async () => {
    const { next, response } = run("/en/about");
    const res = await response;
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("/about");
  });

  it("sends Spanish visitors to /es/", async () => {
    const { response } = run("/", { "accept-language": "es" });
    const res = await response;
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/es/");
  });
});
