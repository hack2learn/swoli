import type { APIRoute } from "astro";
import { LOCALES, localePath } from "../i18n/index.ts";
import { PUBLIC_PATHS, SITE_ORIGIN } from "../lib/site.ts";

export const prerender = true;

function sitemapXml(): string {
  const urls = PUBLIC_PATHS.flatMap((path) => {
    const alternates = [
      ...LOCALES.map(
        (l) =>
          `<xhtml:link rel="alternate" hreflang="${l.code}" href="${SITE_ORIGIN + localePath(l.code, path)}" />`,
      ),
      `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}/" />`,
    ].join("");
    return LOCALES.map(
      (l) =>
        `<url><loc>${SITE_ORIGIN + localePath(l.code, path)}</loc>${alternates}</url>`,
    );
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
}

export const GET: APIRoute = () =>
  new Response(sitemapXml(), {
    headers: { "content-type": "application/xml; charset=utf-8" },
  });
