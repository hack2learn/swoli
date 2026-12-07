import type { APIRoute } from "astro";
import { databaseConfigured, pingDatabase } from "@swoli/db";

export const GET: APIRoute = async () => {
  const body: { web: true; database: "ok" | "error" | "not-configured" } = {
    web: true,
    database: "not-configured",
  };

  if (databaseConfigured()) {
    try {
      body.database = (await pingDatabase()) ? "ok" : "error";
    } catch (error) {
      console.error("Database health check failed", error);
      body.database = "error";
    }
  }

  return new Response(JSON.stringify(body), {
    status: body.database === "error" ? 503 : 200,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
    },
  });
};
