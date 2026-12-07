/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** The visitor's chosen addiction filter, or null for "all". */
    addiction: import("@swoli/db").AddictionSlug | null;
  }
}
