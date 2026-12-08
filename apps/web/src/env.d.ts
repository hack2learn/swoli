/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** The language of this request: from the URL prefix, else the saved choice or browser language. */
    locale: import("./i18n/locales.ts").Locale;
    /** The visitor's chosen addiction filter, or null for "all". */
    addiction: import("@swoli/db").AddictionSlug | null;
    /** The country the visitor chose on the Help now page (a code, or "other"), if any. */
    country: string | null;
  }
}
