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
} from "@swoli/theme";
import {
  DEFAULT_DISPLAY,
  displayFromForm,
  parseDisplay,
  serializeDisplay,
} from "@swoli/theme";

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
  ["warning-text", "warning-bg"],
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
  const fromStyles = new Set([
    "radius",
    "max",
    "font-heading",
    "font-body",
    "min-text",
  ]);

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
  const display = (
    theme: "system" | "light" | "dark",
    colorBlind = false,
    textSize: "default" | "large" | "larger" = "default",
  ) => ({ theme, colorBlind, textSize });

  it("defaults to following the system, with normal text", () => {
    expect(parseDisplay(undefined)).toEqual(DEFAULT_DISPLAY);
    expect(parseDisplay("")).toEqual(DEFAULT_DISPLAY);
    expect(DEFAULT_DISPLAY.textSize).toBe("default");
  });

  it("reads the cookie and ignores anything unexpected", () => {
    expect(parseDisplay("dark")).toEqual(display("dark"));
    expect(parseDisplay("light,cb")).toEqual(display("light", true));
    expect(parseDisplay("cb")).toEqual(display("system", true));
    expect(parseDisplay("large")).toEqual(display("system", false, "large"));
    expect(parseDisplay("dark,cb,larger")).toEqual(
      display("dark", true, "larger"),
    );
    expect(parseDisplay("purple,<script>,huge")).toEqual(DEFAULT_DISPLAY);
  });

  it("writes the cookie, or nothing when everything is the default", () => {
    expect(serializeDisplay(DEFAULT_DISPLAY)).toBeNull();
    expect(serializeDisplay(display("dark", true))).toBe("dark,cb");
    expect(serializeDisplay(display("system", true))).toBe("cb");
    expect(serializeDisplay(display("system", false, "large"))).toBe("large");
    for (const d of [
      display("light", true),
      display("dark", true, "larger"),
      display("system", false, "large"),
    ]) {
      expect(parseDisplay(serializeDisplay(d))).toEqual(d);
    }
  });

  it("reads the menu's form", () => {
    const form = (entries: Record<string, string>) => {
      const f = new FormData();
      for (const [k, v] of Object.entries(entries)) f.set(k, v);
      return f;
    };
    expect(
      displayFromForm(form({ theme: "dark", cb: "on", size: "larger" })),
    ).toEqual(display("dark", true, "larger"));
    expect(displayFromForm(form({ size: "large" }))).toEqual(
      display("system", false, "large"),
    );
    expect(displayFromForm(form({ theme: "nope", size: "huge" }))).toEqual(
      DEFAULT_DISPLAY,
    );
    expect(displayFromForm(form({}))).toEqual(DEFAULT_DISPLAY);
  });
});

describe("text size styles", () => {
  it("scales everything with the root size: no font size in pixels except the phone minimum", () => {
    const pixelSizes = [...globalCss.matchAll(/font-size:\s*([^;]*px[^;]*);/g)]
      .map((m) => m[1]!)
      .filter((v) => !/^max\([\d.]+rem, var\(--min-text\)\)$/.test(v));
    expect(pixelSizes).toEqual([]);
  });

  it("raises phone text and keeps small text at 14px or more on phones", () => {
    expect(globalCss).toContain("--min-text: 0px");
    const small = [...globalCss.matchAll(/font-size:\s*(0\.\d+)rem;/g)]
      .map((m) => m[1]!)
      .filter((v) => Number(v) < 0.9);
    // A size below 0.9rem has to go through the phone minimum, max(..., var(--min-text)).
    expect(small).toEqual([]);
  });

  it("follows the iPhone text size only on touch devices, and lets the visitor's choice win", () => {
    expect(globalCss).toMatch(
      /@supports \(font: -apple-system-body\) \{\s*@media \(hover: none\) and \(pointer: coarse\)/,
    );
    expect(globalCss.indexOf("-apple-system-body")).toBeLessThan(
      globalCss.indexOf('html[data-text="large"]'),
    );
  });
});
