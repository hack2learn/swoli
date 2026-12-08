export const DISPLAY_COOKIE = "swoli_display";

export const THEMES = ["system", "light", "dark"] as const;
export type ThemeChoice = (typeof THEMES)[number];

/** How the visitor wants the site to look. Both choices are optional: the default follows the system. */
export interface Display {
  theme: ThemeChoice;
  /** Color-blind friendly (red-green) palette. */
  colorBlind: boolean;
}

export const DEFAULT_DISPLAY: Display = { theme: "system", colorBlind: false };

/** Reads the cookie, for example "dark" or "dark,cb" or "cb". Anything unexpected is ignored. */
export function parseDisplay(value: string | undefined | null): Display {
  const parts = (value ?? "").split(",").map((p) => p.trim());
  const theme = parts.find((p) => p === "light" || p === "dark");
  return {
    theme: (theme as ThemeChoice | undefined) ?? "system",
    colorBlind: parts.includes("cb"),
  };
}

/** The cookie value, or null when everything is at its default (the cookie is then removed). */
export function serializeDisplay(display: Display): string | null {
  const parts: string[] = [];
  if (display.theme !== "system") parts.push(display.theme);
  if (display.colorBlind) parts.push("cb");
  return parts.length ? parts.join(",") : null;
}

/** Display choices from the menu's form. */
export function displayFromForm(form: FormData): Display {
  const theme = form.get("theme")?.toString();
  return {
    theme: THEMES.includes(theme as ThemeChoice)
      ? (theme as ThemeChoice)
      : "system",
    colorBlind: form.get("cb")?.toString() === "on",
  };
}

/** The browser bar colors for the two themes. */
export const THEME_COLORS = { light: "#1a6bbf", dark: "#0b1322" } as const;
