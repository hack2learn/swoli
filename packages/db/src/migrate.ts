import path from "node:path";
import {
  GetSecretValueCommand,
  SecretsManagerClient,
} from "@aws-sdk/client-secrets-manager";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import { ADDICTIONS } from "./addictions.ts";
import { addictions } from "./schema.ts";

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/;

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

// Runs inside the VPC (invoked by CI). Connects as the database master user to:
//   1. enable PostGIS,
//   2. create the limited `app` role that the website uses with IAM authentication,
//   3. apply SQL migrations,
//   4. give the app role read access and seed reference data.
export async function handler() {
  const appUser = process.env.APP_DB_USER ?? "app";
  if (!IDENTIFIER.test(appUser)) throw new Error("Invalid APP_DB_USER");

  const secrets = new SecretsManagerClient({});
  const secret = await secrets.send(
    new GetSecretValueCommand({ SecretId: env("MASTER_SECRET_ARN") }),
  );
  const { username, password } = JSON.parse(secret.SecretString ?? "{}");

  const client = new pg.Client({
    host: env("DB_HOST"),
    port: Number(process.env.DB_PORT ?? 5432),
    database: env("DB_NAME"),
    user: username,
    password,
    ssl: { rejectUnauthorized: true },
    connectionTimeoutMillis: 10_000,
  });
  await client.connect();

  try {
    await client.query("CREATE EXTENSION IF NOT EXISTS postgis");

    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${appUser}') THEN
          CREATE ROLE ${appUser} LOGIN;
        END IF;
      END
      $$`);
    await client.query(`GRANT rds_iam TO ${appUser}`);

    const migrationsFolder =
      process.env.MIGRATIONS_DIR ??
      path.join(process.env.LAMBDA_TASK_ROOT ?? process.cwd(), "drizzle");
    const db = drizzle(client);
    await migrate(db, { migrationsFolder });

    // Read-only by default. Migrations that add user-writable tables grant write access explicitly.
    await client.query(`GRANT USAGE ON SCHEMA public TO ${appUser}`);
    await client.query(
      `GRANT SELECT ON ALL TABLES IN SCHEMA public TO ${appUser}`,
    );
    await client.query(
      `ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO ${appUser}`,
    );

    for (const a of ADDICTIONS) {
      await db
        .insert(addictions)
        .values(a)
        .onConflictDoUpdate({
          target: addictions.slug,
          set: { name: a.name, sortOrder: a.sortOrder },
        });
    }

    return { ok: true, addictions: ADDICTIONS.length };
  } finally {
    await client.end();
  }
}
