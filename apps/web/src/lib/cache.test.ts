import { describe, expect, it } from "vitest";
import { TtlCache } from "./cache.ts";

describe("TtlCache", () => {
  it("loads once and then serves from memory", async () => {
    const cache = new TtlCache<number>(1000, 10);
    let calls = 0;
    const load = async () => ++calls;
    expect(await cache.getOrLoad("a", load)).toBe(1);
    expect(await cache.getOrLoad("a", load)).toBe(1);
    expect(calls).toBe(1);
  });

  it("loads again after the entry expires", async () => {
    let time = 0;
    const cache = new TtlCache<number>(1000, 10, () => time);
    let calls = 0;
    const load = async () => ++calls;
    await cache.getOrLoad("a", load);
    time = 999;
    expect(await cache.getOrLoad("a", load)).toBe(1);
    time = 1000;
    expect(await cache.getOrLoad("a", load)).toBe(2);
  });

  it("shares one lookup between requests made at the same time", async () => {
    const cache = new TtlCache<number>(1000, 10);
    let calls = 0;
    const load = async () => {
      calls++;
      await Promise.resolve();
      return calls;
    };
    const [x, y] = await Promise.all([
      cache.getOrLoad("a", load),
      cache.getOrLoad("a", load),
    ]);
    expect([x, y, calls]).toEqual([1, 1, 1]);
  });

  it("does not keep failures", async () => {
    const cache = new TtlCache<number>(1000, 10);
    await expect(
      cache.getOrLoad("a", async () => Promise.reject(new Error("no"))),
    ).rejects.toThrow("no");
    expect(await cache.getOrLoad("a", async () => 5)).toBe(5);
  });

  it("drops the oldest entries past the limit", async () => {
    const cache = new TtlCache<number>(1000, 2);
    await cache.getOrLoad("a", async () => 1);
    await cache.getOrLoad("b", async () => 2);
    await cache.getOrLoad("c", async () => 3);
    expect(cache.size).toBe(2);
    let reloaded = false;
    await cache.getOrLoad("a", async () => ((reloaded = true), 1));
    expect(reloaded).toBe(true);
  });
});
