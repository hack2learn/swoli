import { Signer } from "@aws-sdk/rds-signer";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.ts";

export function databaseConfigured(): boolean {
  return Boolean(process.env.DB_HOST);
}

let pool: pg.Pool | undefined;

// The website connects as a limited database role using short-lived IAM tokens, so there is no
// database password anywhere in the web function. Certificates are verified (the RDS CA bundle is
// loaded through NODE_EXTRA_CA_CERTS).
function getPool(): pg.Pool {
  if (pool) return pool;

  const host = process.env.DB_HOST!;
  const port = Number(process.env.DB_PORT ?? 5432);
  const user = process.env.DB_USER ?? "app";
  const region = process.env.AWS_REGION ?? "us-east-1";
  const signer = new Signer({ hostname: host, port, username: user, region });

  pool = new pg.Pool({
    host,
    port,
    user,
    database: process.env.DB_NAME ?? "swoli",
    password: () => signer.getAuthToken(),
    ssl: { rejectUnauthorized: true },
    max: 2,
    idleTimeoutMillis: 60_000,
    connectionTimeoutMillis: 5_000,
  });
  return pool;
}

export function getDb() {
  return drizzle(getPool(), { schema });
}

export async function pingDatabase(): Promise<boolean> {
  const result = await getPool().query("select 1 as ok");
  return result.rows[0]?.ok === 1;
}
