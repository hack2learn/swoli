import type { APIRoute } from "astro";
import { json } from "../../../../lib/auth-api.ts";

export const GET: APIRoute = ({ locals }) => json({ user: locals.user });
