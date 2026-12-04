import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const url = process.env.DRIZZLE_DB_URL ?? process.env.DATABASE_URL_BEHEER;
if (!url) throw new Error("DATABASE_URL_BEHEER ontbreekt (zie .env.example).");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/kern/db/schema",
  out: "./drizzle",
  dbCredentials: { url },
  casing: "snake_case",
  strict: true,
  verbose: true,
});
