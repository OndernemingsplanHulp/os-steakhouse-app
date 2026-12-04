import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/**
 * Verbinding met de app-rol (os_app): géén SUPERUSER en géén BYPASSRLS.
 * Gebruik voor gebruikersdata altijd `withGebruiker` (zie ./withGebruiker.ts).
 */
const globaal = globalThis as unknown as { osPool?: Pool };

function maakPool(): Pool {
  const url = process.env.DATABASE_URL_APP;
  if (!url) throw new Error("DATABASE_URL_APP ontbreekt.");
  return new Pool({ connectionString: url, max: 10 });
}

export const pool = globaal.osPool ?? maakPool();
if (process.env.NODE_ENV !== "production") globaal.osPool = pool;

export const db = drizzle(pool, { schema, casing: "snake_case" });
export type Db = typeof db;
