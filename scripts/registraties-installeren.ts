/**
 * `pnpm registraties:installeren` — zet de standaardformulieren (FOH-logboek en kastelling per
 * vestiging) klaar in een bestaande database, zonder iets te wissen. Vestigingen die ze al
 * hebben worden overgeslagen. Draait als de eerste actieve beheerder (via de app-rol en RLS).
 */
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { laadEnv } from "./env";

laadEnv();

async function main() {
  const beheerUrl = process.env.DATABASE_URL_BEHEER;
  if (!beheerUrl) throw new Error("DATABASE_URL_BEHEER ontbreekt.");
  const beheerPool = new Pool({ connectionString: beheerUrl, max: 1 });
  const { installeerStandaardFormulieren } = await import("../src/modules/registraties/service");
  const { pool } = await import("../src/kern/db/client");
  try {
    const res = await drizzle(beheerPool).execute<{ id: string }>(
      sql`select gebruiker_id as id from gebruiker_rol where rol = 'org_beheerder' order by toegekend_op limit 1`,
    );
    const beheerder = res.rows[0]?.id;
    if (!beheerder) throw new Error("Geen beheerder gevonden.");
    const aantal = await installeerStandaardFormulieren(beheerder);
    console.log(`Klaar: ${aantal} formulier(en) toegevoegd.`);
  } finally {
    await beheerPool.end();
    await pool.end();
  }
}

main().catch((fout: unknown) => {
  console.error("Installeren mislukt:", fout instanceof Error ? fout.message : fout);
  process.exitCode = 1;
});
