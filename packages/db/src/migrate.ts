import path from "node:path";
import {
  GetSecretValueCommand,
  SecretsManagerClient,
} from "@aws-sdk/client-secrets-manager";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import { ADDICTIONS } from "./addictions.ts";
import {
  DAILY_READING_SETS,
  DAILY_READING_SETS_ES,
} from "./data/daily-readings.ts";
import { FELLOWSHIPS } from "./fellowships.ts";
import { addictions, dailyReadings, fellowships } from "./schema.ts";

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/;

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

// Runs inside the VPC (invoked by CI). Connects as the database master user to:
//   1. enable PostGIS and pg_trgm (fast meeting name search),
//   2. create the limited roles that the website (`app`) and the importer (`importer`) use with
//      IAM authentication,
//   3. apply SQL migrations,
//   4. give the app role read access and seed reference data.
export async function handler() {
  const appUser = process.env.APP_DB_USER ?? "app";
  const importerUser = process.env.IMPORTER_DB_USER ?? "importer";
  for (const name of [appUser, importerUser]) {
    if (!IDENTIFIER.test(name))
      throw new Error(`Invalid database role name: ${name}`);
  }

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
    await client.query("CREATE EXTENSION IF NOT EXISTS pg_trgm");

    for (const role of [appUser, importerUser]) {
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${role}') THEN
            CREATE ROLE ${role} LOGIN;
          END IF;
        END
        $$`);
      await client.query(`GRANT rds_iam TO ${role}`);
      await client.query(`GRANT USAGE ON SCHEMA public TO ${role}`);
    }

    const migrationsFolder =
      process.env.MIGRATIONS_DIR ??
      path.join(process.env.LAMBDA_TASK_ROOT ?? process.cwd(), "drizzle");
    const db = drizzle(client);
    await migrate(db, { migrationsFolder });

    // Read-only by default. Migrations that add user-writable tables grant write access explicitly.
    await client.query(
      `GRANT SELECT ON ALL TABLES IN SCHEMA public TO ${appUser}`,
    );
    await client.query(
      `ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO ${appUser}`,
    );

    // The website writes only these account tables.
    await client.query(
      `GRANT SELECT, INSERT, UPDATE, DELETE ON users, sessions, meeting_favorites, event_favorites, meeting_votes, activity_votes, recovery_codes, used_challenges TO ${appUser}`,
    );
    await client.query(
      `GRANT USAGE ON SEQUENCE users_id_seq, sessions_id_seq, recovery_codes_id_seq TO ${appUser}`,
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

    for (const f of FELLOWSHIPS) {
      await db
        .insert(fellowships)
        .values({
          slug: f.slug,
          name: f.name,
          addictions: [...f.addictions],
          audience: f.audience,
        })
        .onConflictDoUpdate({
          target: fellowships.slug,
          set: {
            name: f.name,
            addictions: [...f.addictions],
            audience: f.audience,
          },
        });
    }

    // Spanish rows reuse the English theme and angle for the same day.
    const dailySets = [
      ...Object.entries(DAILY_READING_SETS).map(([set, readings]) => ({
        set,
        language: "en",
        readings,
      })),
      ...Object.entries(DAILY_READING_SETS_ES).map(([set, readings]) => ({
        set,
        language: "es",
        readings: readings.map((r, i) => ({
          ...DAILY_READING_SETS[set as keyof typeof DAILY_READING_SETS][i],
          ...r,
        })),
      })),
    ];
    for (const { set, language, readings } of dailySets) {
      await db
        .insert(dailyReadings)
        .values(readings.map((r) => ({ set, language, ...r })))
        .onConflictDoUpdate({
          target: [
            dailyReadings.set,
            dailyReadings.language,
            dailyReadings.day,
          ],
          set: {
            theme: sql`excluded.theme`,
            angle: sql`excluded.angle`,
            quote: sql`excluded.quote`,
            reflection: sql`excluded.reflection`,
          },
        });
    }

    return {
      ok: true,
      addictions: ADDICTIONS.length,
      fellowships: FELLOWSHIPS.length,
    };
  } finally {
    await client.end();
  }
}
