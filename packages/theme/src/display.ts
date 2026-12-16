export const DISPLAY_COOKIE = "swoli_display";

export const THEMES = ["system", "light", "dark"] as const;
export type ThemeChoice = (typeof THEMES)[number];

export const TEXT_SIZES = ["default", "large", "larger"] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

/** How the visitor wants the site to look. Both choices are optional: the default follows the system. */
export interface Display {
  theme: ThemeChoice;
  /** Color-blind friendly (red-green) palette. */
  colorBlind: boolean;
  /** Text size on top of the device's own setting: about 115% (large) or 130% (larger). */
  textSize: TextSize;
}

export const DEFAULT_DISPLAY: Display = {
  theme: "system",
  colorBlind: false,
  textSize: "default",
};

/** Reads the cookie, for example "dark", "dark,cb,large" or "cb". Anything unexpected is ignored. */
export function parseDisplay(value: string | undefined | null): Display {
  const parts = (value ?? "").split(",").map((p) => p.trim());
  const theme = parts.find((p) => p === "light" || p === "dark");
  const textSize = parts.find((p) => p === "large" || p === "larger");
  return {
    theme: (theme as ThemeChoice | undefined) ?? "system",
    colorBlind: parts.includes("cb"),
    textSize: (textSize as TextSize | undefined) ?? "default",
  };
}

/** The cookie value, or null when everything is at its default (the cookie is then removed). */
export function serializeDisplay(display: Display): string | null {
  const parts: string[] = [];
  if (display.theme !== "system") parts.push(display.theme);
  if (display.colorBlind) parts.push("cb");
  if (display.textSize !== "default") parts.push(display.textSize);
  return parts.length ? parts.join(",") : null;
}

/** Display choices from the menu's form. */
export function displayFromForm(form: FormData): Display {
  const theme = form.get("theme")?.toString();
  const size = form.get("size")?.toString();
  return {
    theme: THEMES.includes(theme as ThemeChoice)
      ? (theme as ThemeChoice)
      : "system",
    colorBlind: form.get("cb")?.toString() === "on",
    textSize: TEXT_SIZES.includes(size as TextSize)
      ? (size as TextSize)
      : "default",
  };
}

/** The browser bar colors for the two themes. */
export const THEME_COLORS = { light: "#1a6bbf", dark: "#0b1322" } as const;
