/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** The language of this request: from the URL prefix, else the saved choice or browser language. */
    locale: import("./i18n/locales.ts").Locale;
    /** The visitor's chosen addiction filter, or null for "all". */
    addiction: import("@swoli/db").AddictionSlug | null;
    /** The country the visitor chose on the Help now page (a code, or "other"), if any. */
    country: string | null;
    /** How the visitor wants the site to look (theme and color-blind palette). */
    /** The signed-in user, or null. */
    user: import("@swoli/db").AccountUser | null;
    /** The session token this request came with (cookie or Bearer), for signing out. */
    sessionToken: string | null;
    display: import("./lib/display.ts").Display;
  }
}
