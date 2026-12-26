// @ts-check
import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import react from "@astrojs/react";

export default defineConfig({
  site: "https://www.soberwayoflife.org",
  output: "server",
  adapter: node({ mode: "standalone" }),
  security: {
    // Hosts Astro may trust (from Host or X-Forwarded-Host). CloudFront forwards the visitor's host
    // as X-Forwarded-Host, and Astro's cross-site form check compares the Origin header against it.
    allowedDomains: [
      { hostname: "staging.soberwayoflife.org", protocol: "https" },
      { hostname: "beta.soberwayoflife.org", protocol: "https" },
      { hostname: "soberwayoflife.org", protocol: "https" },
      { hostname: "www.soberwayoflife.org", protocol: "https" },
      { hostname: "localhost" },
    ],
  },
  integrations: [react()],
});
