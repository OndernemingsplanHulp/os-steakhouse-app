/** Voert migraties uit met de beheerrol (os_beheer). `--test` = testdatabase. */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { laadEnv } from "./env";

laadEnv();

const test = process.argv.includes("--test");
const url = test ? process.env.DATABASE_URL_TEST_BEHEER : process.env.DATABASE_URL_BEHEER;
if (!url) {
  console.error(`${test ? "DATABASE_URL_TEST_BEHEER" : "DATABASE_URL_BEHEER"} ontbreekt.`);
  process.exit(1);
}

const pool = new Pool({ connectionString: url, max: 1 });
migrate(drizzle(pool), { migrationsFolder: "./drizzle" })
  .then(() => console.log(`Migraties uitgevoerd (${test ? "test" : "ontwikkeling"}).`))
  .catch((fout: unknown) => {
    console.error("Migratie mislukt:", fout instanceof Error ? fout.message : fout);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
