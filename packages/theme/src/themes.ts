/**
 * Every colour on the site is a CSS variable defined here, once per theme, so a page never hard-codes a colour.
 * Themes:
 *  - light and dark (the visitor can force one; otherwise the system's choice applies),
 *  - color-blind friendly (red-green): green becomes blue and red becomes orange (Okabe-Ito colors), on top of
 *    either light or dark,
 *  - "increase contrast": stronger lines and muted text, when the system asks for it.
 * `themeCss()` writes them all as one stylesheet, and the tests check that every text and background pair that
 * the stylesheet uses is readable (WCAG AA) in all four combinations.
 */

export type Tokens = Record<string, string>;

export const LIGHT: Tokens = {
  // Page, surfaces and text
  bg: "#f6faff",
  card: "#ffffff",
  line: "#dbe6f3",
  ink: "#17233b",
  muted: "#55627a",
  navy: "#0d2f6b", // headings and strong text
  blue: "#1a6bbf", // links
  "green-text": "#1d7a1d",
  "help-text": "#9f2e15",
  // Fills that carry white text
  green: "#23802a",
  "green-dark": "#1b6a21",
  help: "#c23b1e",
  "help-dark": "#9f2e15",
  "navy-fill": "#0d2f6b",
  "navy-fill-dark": "#08204a",
  "blue-fill": "#1a6bbf",
  "on-fill": "#ffffff",
  "footer-text": "#cfe0f7",
  // Header and hero
  "header-top": "#ffffff",
  "header-bottom": "#eef5ff",
  "hero-bg": "#bfe0fb",
  "hero-filter": "none",
  "hero-shadow":
    "0 0 14px rgba(255, 255, 255, 0.85), 0 0 4px rgba(255, 255, 255, 0.7)",
  // Soft tints for labels and notes
  "tint-blue": "#eaf3ff",
  "tint-green": "#e8f6e8",
  "tint-green-line": "#b8e0b8",
  "amber-bg": "#fff1d6",
  heart: "#b3001b",
  strap: "#f6c21c",
  "strap-text": "#5a3d00",
  "amber-text": "#7a4b00",
  "note-bg": "#fff8e1",
  "note-line": "#f5d77a",
  // Same orange note in every theme, with dark text
  "warning-bg": "#ff9966",
  "warning-text": "#1f1300",
  "online-bg": "#e3f0ff",
  "online-text": "#124a8f",
  "teal-bg": "#d9f2ee",
  "teal-text": "#0b5d54",
  "teal-soft": "#eefaf8",
  "teal-line": "#b5e3dc",
  "purple-bg": "#efe3fb",
  "purple-text": "#54238a",
  "purple-soft": "#f6eefd",
  "purple-line": "#dcc3f3",
  "purple-likely": "#6b3f9c",
  "purple-likely-line": "#bda0dc",
  "neutral-bg": "#eef2f7",
  "neutral-line": "#b9c4d3",
  // Map
  "map-bg": "#e8f1fb",
  "map-cluster": "#1d7a1d",
  "map-point": "#2a9d2a",
  "map-origin": "#1a6bbf",
  "map-ring": "#ffffff",
  "map-origin-size": "8",
  // Shadows
  "shadow-header":
    "inset 0 1px 0 rgba(255, 255, 255, 0.95), inset 0 -3px 0 rgba(30, 120, 210, 0.1), 0 2px 3px rgba(13, 47, 107, 0.12), 0 10px 22px -6px rgba(13, 47, 107, 0.3), 0 24px 40px -20px rgba(13, 47, 107, 0.3)",
  "shadow-ring": "0 0 0 1px rgba(13, 47, 107, 0.2)",
  "shadow-pop": "0 12px 28px -8px rgba(13, 47, 107, 0.35)",
  "shadow-float": "0 4px 12px rgba(13, 47, 107, 0.3)",
  "shadow-card": "0 6px 20px rgba(13, 47, 107, 0.07)",
  "shadow-tiny": "0 1px 2px rgba(13, 47, 107, 0.08)",
  "shadow-focus": "0 3px 8px rgba(30, 120, 210, 0.25)",
  "shadow-help": "0 2px 6px rgba(159, 46, 21, 0.35)",
  // Sober day count: green, orange for color blindness
  "badge-bg": "#23802a",
  "badge-text": "#ffffff",
};

export const DARK: Tokens = {
  bg: "#0b1322",
  card: "#131d33",
  line: "#2c3d5e",
  ink: "#e7edf8",
  muted: "#a8b5cc",
  navy: "#d4e4ff",
  blue: "#74b6ff",
  "green-text": "#7bd47b",
  "help-text": "#ff9a85",
  green: "#27802c",
  "green-dark": "#1f6a24",
  help: "#c23b1e",
  "help-dark": "#9f2e15",
  "navy-fill": "#1b4488",
  "navy-fill-dark": "#133468",
  "blue-fill": "#1a6bbf",
  "on-fill": "#ffffff",
  "footer-text": "#c3d3ee",
  "header-top": "#162340",
  "header-bottom": "#0f1a30",
  "hero-bg": "#10203a",
  "hero-filter": "brightness(0.55) saturate(0.9)",
  "hero-shadow": "0 0 14px rgba(0, 0, 0, 0.85), 0 0 4px rgba(0, 0, 0, 0.7)",
  "tint-blue": "#1a2a4a",
  "tint-green": "#143019",
  "tint-green-line": "#2c5a33",
  "amber-bg": "#3b2b0c",
  heart: "#8f0016",
  strap: "#d9a60f",
  "strap-text": "#2b1d00",
  "amber-text": "#ffd98a",
  "note-bg": "#3a3010",
  "note-line": "#6b5a1c",
  "warning-bg": "#ff9966",
  "warning-text": "#1f1300",
  "online-bg": "#18305c",
  "online-text": "#a6cdff",
  "teal-bg": "#0f3a36",
  "teal-text": "#86e3d5",
  "teal-soft": "#10302e",
  "teal-line": "#235b55",
  "purple-bg": "#2d1d48",
  "purple-text": "#dcc0ff",
  "purple-soft": "#241a3a",
  "purple-line": "#4b3571",
  "purple-likely": "#d0b3f5",
  "purple-likely-line": "#6a4f93",
  "neutral-bg": "#1b2842",
  "neutral-line": "#40537a",
  "map-bg": "#16223a",
  "map-cluster": "#1f7a28",
  "map-point": "#3fb548",
  "map-origin": "#74b6ff",
  "map-ring": "#ffffff",
  "map-origin-size": "8",
  "shadow-header":
    "inset 0 1px 0 rgba(255, 255, 255, 0.06), inset 0 -3px 0 rgba(116, 182, 255, 0.12), 0 2px 3px rgba(0, 0, 0, 0.4), 0 10px 22px -6px rgba(0, 0, 0, 0.6), 0 24px 40px -20px rgba(0, 0, 0, 0.6)",
  "shadow-ring": "0 0 0 1px rgba(255, 255, 255, 0.25)",
  "shadow-pop": "0 12px 28px -8px rgba(0, 0, 0, 0.7)",
  "shadow-float": "0 4px 12px rgba(0, 0, 0, 0.6)",
  "shadow-card": "0 6px 20px rgba(0, 0, 0, 0.35)",
  "shadow-tiny": "0 1px 2px rgba(0, 0, 0, 0.4)",
  "shadow-focus": "0 3px 8px rgba(116, 182, 255, 0.35)",
  "shadow-help": "0 2px 6px rgba(0, 0, 0, 0.5)",
  "badge-bg": "#27802c",
  "badge-text": "#ffffff",
};

/** Color-blind friendly (red-green), over the light theme. Only what differs is listed. */
export const CB_LIGHT: Tokens = {
  "green-text": "#00568a",
  green: "#0072b2",
  "green-dark": "#005a8f",
  help: "#b35900",
  "help-dark": "#8a4400",
  "help-text": "#8a4400",
  "tint-green": "#dcedf9",
  "tint-green-line": "#b5d6ee",
  "map-cluster": "#8a4400",
  "map-point": "#d55e00",
  "map-origin": "#0072b2",
  "map-ring": "#17233b",
  "map-origin-size": "11",
  "shadow-help": "0 2px 6px rgba(138, 68, 0, 0.35)",
  "badge-bg": "#ff9966",
  "badge-text": "#1f1300",
};

/** Color-blind friendly (red-green), over the dark theme. */
export const CB_DARK: Tokens = {
  "green-text": "#8fc9f2",
  green: "#0072b2",
  "green-dark": "#005a8f",
  help: "#b35900",
  "help-dark": "#8a4400",
  "help-text": "#ffb066",
  "tint-green": "#14304a",
  "tint-green-line": "#2a5a7a",
  "map-cluster": "#b35900",
  "map-point": "#f0a81a",
  "map-origin": "#56b4e9",
  "map-ring": "#ffffff",
  "map-origin-size": "11",
  "shadow-help": "0 2px 6px rgba(0, 0, 0, 0.5)",
  "badge-bg": "#ff9966",
  "badge-text": "#1f1300",
};

/** "Increase contrast" in the system settings: stronger lines and muted text. */
export const CONTRAST_LIGHT: Tokens = {
  line: "#6b7a94",
  muted: "#3d4a60",
  "neutral-line": "#6b7a94",
};
export const CONTRAST_DARK: Tokens = {
  line: "#8a9bb8",
  muted: "#c4cfe2",
  "neutral-line": "#8a9bb8",
};

/** The tokens in effect for one of the four combinations (before any "increase contrast" setting). */
export function effectiveTokens(dark: boolean, colorBlind: boolean): Tokens {
  return {
    ...(dark ? DARK : LIGHT),
    ...(colorBlind ? (dark ? CB_DARK : CB_LIGHT) : {}),
  };
}

function declarations(tokens: Tokens): string {
  return Object.entries(tokens)
    .map(([name, value]) => `--${name}:${value};`)
    .join("");
}

/**
 * The stylesheet for all themes. Rules for dark mode come twice: once for when the visitor chose dark
 * (`data-theme="dark"`) and once for when the system is dark and they did not choose light. Later rules win,
 * so each layer (base, color-blind, contrast) is written for light first and then for dark.
 */
export function themeCss(): string {
  const SYSTEM_DARK = ':root:not([data-theme="light"])';
  const CHOSEN_DARK = ':root[data-theme="dark"]';
  const dark = (inner: (selector: string) => string) =>
    `@media (prefers-color-scheme:dark){${inner(SYSTEM_DARK)}}${inner(CHOSEN_DARK)}`;
  const cb = (selector: string) => `${selector}[data-cb]`;

  return [
    `:root{color-scheme:light;${declarations(LIGHT)}}`,
    `${cb(":root")}{${declarations(CB_LIGHT)}}`,
    dark((s) => `${s}{color-scheme:dark;${declarations(DARK)}}`),
    dark((s) => `${cb(s)}{${declarations(CB_DARK)}}`),
    `@media (prefers-contrast:more){:root{${declarations(CONTRAST_LIGHT)}}`,
    `${dark((s) => `${s}{${declarations(CONTRAST_DARK)}}`)}}`,
  ].join("\n");
}

/** WCAG relative luminance and contrast ratio of two #rrggbb colors. */
export function contrastRatio(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}
