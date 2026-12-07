// Bundles the built Astro server into dist/web.zip for Lambda (handler: run.sh, via the Lambda Web Adapter).
import { execFileSync } from "node:child_process";
import { chmodSync, cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { build } from "esbuild";

const out = "dist/lambda";
rmSync(out, { recursive: true, force: true });
rmSync("dist/web.zip", { force: true });
mkdirSync(out, { recursive: true });

await build({
  entryPoints: ["dist/server/entry.mjs"],
  outfile: `${out}/server/entry.mjs`,
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  external: ["pg-native"],
  banner: {
    js: "import { createRequire as __swoliCreateRequire } from 'node:module'; const require = __swoliCreateRequire(import.meta.url);",
  },
  logLevel: "warning",
});

writeFileSync(`${out}/run.sh`, "#!/bin/sh\nexec node server/entry.mjs\n");
chmodSync(`${out}/run.sh`, 0o755);
cpSync(
  "../../packages/db/certs/rds-global-bundle.pem",
  `${out}/rds-global-bundle.pem`,
);
execFileSync("zip", ["-qr", "../web.zip", "."], { cwd: out });
console.log("Wrote dist/web.zip");
