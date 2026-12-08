// Bundles the importer Lambda into dist/importer.zip (handler: handler.handler).
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { build } from "esbuild";

const out = "dist/importer";
rmSync("dist", { recursive: true, force: true });
mkdirSync(out, { recursive: true });

await build({
  entryPoints: ["src/handler.ts"],
  outfile: `${out}/handler.mjs`,
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  external: ["pg-native"],
  banner: {
    js: "import { createRequire as __swoliCreateRequire } from 'node:module'; const require = __swoliCreateRequire(import.meta.url);",
  },
});

cpSync("../db/certs/rds-global-bundle.pem", `${out}/rds-global-bundle.pem`);
execFileSync("zip", ["-qr", "../importer.zip", "."], { cwd: out });
console.log("Wrote dist/importer.zip");
