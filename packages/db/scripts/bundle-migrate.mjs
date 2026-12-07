// Bundles the migration Lambda into dist/migrate.zip (handler: migrate.handler).
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { build } from "esbuild";

const out = "dist/migrate";
rmSync("dist", { recursive: true, force: true });
mkdirSync(out, { recursive: true });

await build({
  entryPoints: ["src/migrate.ts"],
  outfile: `${out}/migrate.mjs`,
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  external: ["pg-native"],
  banner: {
    js: "import { createRequire as __swoliCreateRequire } from 'node:module'; const require = __swoliCreateRequire(import.meta.url);",
  },
});

cpSync("drizzle", `${out}/drizzle`, { recursive: true });
cpSync("certs/rds-global-bundle.pem", `${out}/rds-global-bundle.pem`);
execFileSync("zip", ["-qr", "../migrate.zip", "."], { cwd: out });
console.log("Wrote dist/migrate.zip");
