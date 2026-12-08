import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CB_DARK,
  CB_LIGHT,
  CONTRAST_DARK,
  CONTRAST_LIGHT,
  DARK,
  LIGHT,
  contrastRatio,
  effectiveTokens,
  themeCss,
} from "./themes.ts";
import {
  DEFAULT_DISPLAY,
  displayFromForm,
  parseDisplay,
  serializeDisplay,
} from "./display.ts";

const src = path.resolve(import.meta.dirname, "..");
const globalCss = readFileSync(path.join(src, "styles/global.css"), "utf8");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? files(full) : [full];
  });
}

/** Text on a background must reach WCAG AA (4.5:1). */
const TEXT_PAIRS: [string, string][] = [
  ...["bg", "card"].flatMap((bg) =>
    ["ink", "muted", "navy", "blue", "green-text", "help-text"].map(
      (fg): [string, string] => [fg, bg],
    ),
  ),
  ["on-fill", "green"],
  ["on-fill", "green-dark"],
  ["on-fill", "help"],
  ["on-fill", "help-dark"],
  ["on-fill", "navy-fill"],
  ["on-fill", "navy-fill-dark"],
  ["on-fill", "blue-fill"],
  ["on-fill", "exit-bg"],
  ["on-fill", "exit-focus"],
  ["on-fill", "map-cluster"],
  ["footer-text", "navy-fill"],
  ["green-text", "tint-green"],
  ["amber-text", "amber-bg"],
  ["online-text", "online-bg"],
  ["teal-text", "teal-bg"],
  ["teal-text", "teal-soft"],
  ["purple-text", "purple-bg"],
  ["purple-text", "purple-soft"],
  ["purple-likely", "card"],
  ["ink", "note-bg"],
  ["muted", "neutral-bg"],
  ["navy", "tint-blue"],
  ["ink", "tint-blue"],
  ["ink", "tint-green"],
];

const COMBINATIONS = [
  { name: "light", dark: false, cb: false },
  { name: "light, color-blind", dark: false, cb: true },
  { name: "dark", dark: true, cb: false },
  { name: "dark, color-blind", dark: true, cb: true },
];

describe("theme colors", () => {
  for (const c of COMBINATIONS) {
    it(`all text is readable in ${c.name}`, () => {
      const t = effectiveTokens(c.dark, c.cb);
      const failures = TEXT_PAIRS.map(([fg, bg]) => ({
        fg,
        bg,
        ratio: contrastRatio(t[fg]!, t[bg]!),
      })).filter((p) => p.ratio < 4.5);
      expect(failures).toEqual([]);
    });

    it(`the map pins stand out from the map in ${c.name}`, () => {
      const t = effectiveTokens(c.dark, c.cb);
      expect(contrastRatio(t["map-point"]!, t["map-bg"]!)).toBeGreaterThan(2);
      expect(contrastRatio(t["map-origin"]!, t["map-bg"]!)).toBeGreaterThan(2);
    });

    it(`"increase contrast" makes lines and muted text stronger in ${c.name}`, () => {
      const t = {
        ...effectiveTokens(c.dark, c.cb),
        ...(c.dark ? CONTRAST_DARK : CONTRAST_LIGHT),
      };
      expect(contrastRatio(t.line!, t.card!)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(t.muted!, t.card!)).toBeGreaterThanOrEqual(7);
    });
  }

  it("green and red are replaced by blue and orange for color blindness", () => {
    const rgb = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      return { r: r!, g: g!, b: b! };
    };
    for (const palette of [CB_LIGHT, CB_DARK]) {
      const green = rgb(palette.green!);
      expect(green.b).toBeGreaterThan(green.g); // blue, not green
      const help = rgb(palette.help!);
      expect(help.r).toBeGreaterThan(help.b * 3); // orange, not red or purple
      expect(help.g).toBeGreaterThan(40);
    }
  });

  it("the color-blind and contrast sets only change tokens that exist", () => {
    for (const set of [CB_LIGHT, CB_DARK, CONTRAST_LIGHT, CONTRAST_DARK]) {
      for (const name of Object.keys(set)) expect(LIGHT).toHaveProperty(name);
    }
    expect(Object.keys(DARK).sort()).toEqual(Object.keys(LIGHT).sort());
  });
});

describe("the stylesheet", () => {
  const defined = new Set(Object.keys(LIGHT));
  const fromStyles = new Set(["radius", "max", "font-heading", "font-body"]);

  it("only uses variables that every theme defines", () => {
    const text = [
      globalCss,
      ...files(src)
        .filter((f) => /\.(astro|tsx)$/.test(f))
        .map((f) => readFileSync(f, "utf8")),
    ].join("\n");
    const used = [...text.matchAll(/var\(--([a-z0-9-]+)/g)].map((m) => m[1]!);
    const missing = [...new Set(used)].filter(
      (v) => !defined.has(v) && !fromStyles.has(v),
    );
    expect(missing).toEqual([]);
  });

  it("has no colors of its own: they all come from the themes", () => {
    const raw = [...globalCss.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g)]
      .map((m) => m[0])
      // A plain black shadow works on any theme.
      .filter((c) => !/^rgba\(0, 0, 0, /.test(c));
    expect(raw).toEqual([]);
  });

  it("writes light, dark, color-blind and increased-contrast rules", () => {
    const css = themeCss();
    expect(css).toContain(":root{color-scheme:light;");
    expect(css).toContain(":root[data-cb]{");
    expect(css).toContain(
      '@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){color-scheme:dark;',
    );
    expect(css).toContain(':root[data-theme="dark"]{color-scheme:dark;');
    expect(css).toContain(':root[data-theme="dark"][data-cb]{');
    expect(css).toContain("@media (prefers-contrast:more)");
  });

  it("orders the rules so dark beats light-color-blind, and dark-color-blind beats dark", () => {
    const css = themeCss();
    const at = (s: string) => css.indexOf(s);
    expect(at(":root[data-cb]{")).toBeLessThan(
      at(':root[data-theme="dark"]{color-scheme:dark'),
    );
    expect(at(':root[data-theme="dark"]{color-scheme:dark')).toBeLessThan(
      at(':root[data-theme="dark"][data-cb]{'),
    );
  });

  it("writes every token in the base rules", () => {
    const css = themeCss();
    for (const name of Object.keys(LIGHT)) expect(css).toContain(`--${name}:`);
  });
});

describe("display choice", () => {
  it("defaults to following the system", () => {
    expect(parseDisplay(undefined)).toEqual(DEFAULT_DISPLAY);
    expect(parseDisplay("")).toEqual(DEFAULT_DISPLAY);
  });

  it("reads the cookie and ignores anything unexpected", () => {
    expect(parseDisplay("dark")).toEqual({ theme: "dark", colorBlind: false });
    expect(parseDisplay("light,cb")).toEqual({
      theme: "light",
      colorBlind: true,
    });
    expect(parseDisplay("cb")).toEqual({ theme: "system", colorBlind: true });
    expect(parseDisplay("purple,<script>")).toEqual(DEFAULT_DISPLAY);
  });

  it("writes the cookie, or nothing when everything is the default", () => {
    expect(serializeDisplay(DEFAULT_DISPLAY)).toBeNull();
    expect(serializeDisplay({ theme: "dark", colorBlind: true })).toBe(
      "dark,cb",
    );
    expect(serializeDisplay({ theme: "system", colorBlind: true })).toBe("cb");
    expect(
      parseDisplay(serializeDisplay({ theme: "light", colorBlind: true })),
    ).toEqual({ theme: "light", colorBlind: true });
  });

  it("reads the menu's form", () => {
    const form = (entries: Record<string, string>) => {
      const f = new FormData();
      for (const [k, v] of Object.entries(entries)) f.set(k, v);
      return f;
    };
    expect(displayFromForm(form({ theme: "dark", cb: "on" }))).toEqual({
      theme: "dark",
      colorBlind: true,
    });
    expect(displayFromForm(form({ theme: "nope" }))).toEqual(DEFAULT_DISPLAY);
    expect(displayFromForm(form({}))).toEqual(DEFAULT_DISPLAY);
  });
});
