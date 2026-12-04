/** Eenmalig vóór alle tests: migraties op de testdatabase. */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { laadEnv } from "../../scripts/env";

export async function setup() {
  laadEnv();
  const url = process.env.DATABASE_URL_TEST_BEHEER;
  if (!url) throw new Error("DATABASE_URL_TEST_BEHEER ontbreekt (draai pnpm db:init).");
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
  } finally {
    await pool.end();
  }
}
