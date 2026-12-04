/**
 * Eenmalige lokale database-inrichting (ontwikkeling en test).
 * - Maakt de rollen os_beheer (eigenaar, migraties) en os_app (app, zonder SUPERUSER/BYPASSRLS).
 * - Maakt de databases os_dev en os_test.
 * - Zet standaardrechten zodat os_app alleen DML mag.
 * Idempotent: veilig om opnieuw te draaien. Wachtwoorden worden gegenereerd en alleen in .env.local gezet.
 */
import { randomBytes } from "node:crypto";
import pg from "pg";
import { laadEnv, vulEnvAan } from "./env";

laadEnv();

const host = process.env.PG_HOST ?? "localhost";
const poort = process.env.PG_PORT ?? "5432";
const superWachtwoord = process.env.PG_SUPERUSER_WACHTWOORD;
if (!superWachtwoord) {
  console.error("PG_SUPERUSER_WACHTWOORD ontbreekt in .env.local (zie README).");
  process.exit(1);
}

const geheim = () => randomBytes(24).toString("base64url").replace(/[^A-Za-z0-9]/g, "");

// Bestaande wachtwoorden hergebruiken; anders nieuwe maken.
const wachtwoordUitUrl = (url?: string) => (url ? new URL(url).password : undefined);
const beheerWachtwoord = wachtwoordUitUrl(process.env.DATABASE_URL_BEHEER) ?? geheim();
const appWachtwoord = wachtwoordUitUrl(process.env.DATABASE_URL_APP) ?? geheim();

const url = (rol: string, ww: string, db: string) => `postgres://${rol}:${ww}@${host}:${poort}/${db}`;

async function metClient<T>(db: string, fn: (c: pg.Client) => Promise<T>): Promise<T> {
  const client = new pg.Client({
    host,
    port: Number(poort),
    user: "postgres",
    password: superWachtwoord,
    database: db,
  });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

const id = (s: string) => pg.escapeIdentifier(s);
const lit = (s: string) => pg.escapeLiteral(s);

async function main() {
  await metClient("postgres", async (c) => {
    for (const [rol, ww, extra] of [
      ["os_beheer", beheerWachtwoord, ""],
      ["os_app", appWachtwoord, ""],
    ] as const) {
      const bestaat = await c.query("select 1 from pg_roles where rolname = $1", [rol]);
      const opties = `LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB ${extra} PASSWORD ${lit(ww)}`;
      await c.query(
        bestaat.rowCount ? `ALTER ROLE ${id(rol)} ${opties}` : `CREATE ROLE ${id(rol)} ${opties}`,
      );
    }
    for (const db of ["os_dev", "os_test"]) {
      const bestaat = await c.query("select 1 from pg_database where datname = $1", [db]);
      if (!bestaat.rowCount) await c.query(`CREATE DATABASE ${id(db)} OWNER os_beheer`);
    }
  });

  for (const db of ["os_dev", "os_test"]) {
    await metClient(db, async (c) => {
      await c.query(`
        REVOKE ALL ON DATABASE ${id(db)} FROM PUBLIC;
        GRANT CONNECT, TEMPORARY ON DATABASE ${id(db)} TO os_app;
        ALTER SCHEMA public OWNER TO os_beheer;
        REVOKE CREATE ON SCHEMA public FROM PUBLIC;
        GRANT USAGE ON SCHEMA public TO os_app;
        ALTER DEFAULT PRIVILEGES FOR ROLE os_beheer IN SCHEMA public
          GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO os_app;
        ALTER DEFAULT PRIVILEGES FOR ROLE os_beheer IN SCHEMA public
          GRANT USAGE, SELECT ON SEQUENCES TO os_app;
      `);
    });
  }

  const toegevoegd = vulEnvAan({
    DATABASE_URL_BEHEER: url("os_beheer", beheerWachtwoord, "os_dev"),
    DATABASE_URL_APP: url("os_app", appWachtwoord, "os_dev"),
    DATABASE_URL_TEST_BEHEER: url("os_beheer", beheerWachtwoord, "os_test"),
    DATABASE_URL_TEST_APP: url("os_app", appWachtwoord, "os_test"),
    BETTER_AUTH_SECRET: randomBytes(32).toString("base64url"),
    BETTER_AUTH_URL: "http://localhost:3000",
    SMTP_HOST: "localhost",
    SMTP_PORT: "1025",
    OPSLAG_MAP: "./opslag",
  });
  console.log("Database-inrichting klaar (os_dev, os_test; rollen os_beheer, os_app).");
  if (toegevoegd.length) console.log(`Toegevoegd aan .env.local: ${toegevoegd.join(", ")}`);
}

main().catch((fout: unknown) => {
  console.error("Database-inrichting mislukt:", fout instanceof Error ? fout.message : fout);
  process.exit(1);
});
