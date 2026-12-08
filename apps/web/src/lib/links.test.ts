import { describe, expect, it } from "vitest";
import { directionsLinks, isWebUrl, telHref } from "./links.ts";

describe("links", () => {
  it("builds directions links from coordinates", () => {
    const l = directionsLinks(43.021, -87.9969);
    expect(l.google).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=43.021%2C-87.9969",
    );
    expect(l.apple).toBe("https://maps.apple.com/?daddr=43.021%2C-87.9969");
    expect(l.osm).toBe(
      "https://www.openstreetmap.org/directions?to=43.021%2C-87.9969",
    );
  });

  it("keeps what is needed for one-tap dialling", () => {
    expect(telHref("+1 (929) 205-6099,,123#")).toBe("tel:+19292056099,,123#");
    expect(telHref("<script>")).toBe("tel:");
  });

  it("only treats web addresses as links", () => {
    expect(isWebUrl("https://zoom.us/j/1")).toBe(true);
    expect(isWebUrl("javascript:alert(1)")).toBe(false);
    expect(isWebUrl("zoom.us/j/1")).toBe(false);
    expect(isWebUrl(null)).toBe(false);
  });
});
