import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchCountries } from "./client.ts";

const ok = (data: unknown) =>
  new Response(JSON.stringify({ data, meta: { next_cursor: null } }), {
    status: 200,
  });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Reachout requests", () => {
  it("retries a momentary server error instead of failing the fellowship", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 500 }))
      .mockResolvedValueOnce(ok([{ country: "US" }]));
    vi.stubGlobal("fetch", fetch);

    const countries = fetchCountries("AA", {
      apiKey: "key",
      deadline: Date.now() + 60_000,
    });
    await vi.runAllTimersAsync();
    expect(await countries).toEqual(["US"]);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("gives up with the server's status after repeated errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 503 })),
    );

    const countries = fetchCountries("AA", {
      apiKey: "key",
      deadline: Date.now() + 600_000,
    });
    const failed = expect(countries).rejects.toThrow("Reachout HTTP 503");
    await vi.runAllTimersAsync();
    await failed;
  });
});
