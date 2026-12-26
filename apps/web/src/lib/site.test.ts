import { describe, expect, it } from "vitest";
import { GET } from "../pages/sitemap.xml.ts";
import { LOCALES } from "../i18n/index.ts";
import { PUBLIC_PATHS, SITE_ORIGIN } from "./site.ts";

async function sitemap(): Promise<string> {
  return (await GET({} as never)).text();
}

describe("sitemap.xml", () => {
  it("lists every public path in every locale", async () => {
    const xml = await sitemap();
    const count = xml.match(/<url>/g)?.length ?? 0;
    expect(count).toBe(PUBLIC_PATHS.length * LOCALES.length);
  });

  it("uses only the canonical origin in loc", async () => {
    const locs = [...(await sitemap()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (m) => m[1],
    );
    expect(locs.length).toBeGreaterThan(0);
    for (const loc of locs) expect(loc.startsWith(SITE_ORIGIN + "/")).toBe(true);
  });

  it("gives each url hreflang alternates for every locale and x-default", async () => {
    const urls = (await sitemap()).match(/<url>.*?<\/url>/g) ?? [];
    for (const url of urls) {
      for (const l of LOCALES)
        expect(url).toContain(`hreflang="${l.code}"`);
      expect(url).toContain('hreflang="x-default"');
    }
  });
});
