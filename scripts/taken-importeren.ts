/**
 * `pnpm taken:importeren <bestand.json>` — zet de lijsten van Taken & checklists van één vestiging
 * klaar uit een importbestand (zie docs/BEHEER.md). Het bestand bevat echte bedrijfsinhoud en
 * staat daarom niet in Git (map `bronnen/`). Idempotent: bestaande lijsten (op naam) blijven
 * ongemoeid. Draait als de eerste actieve beheerder (via de app-rol en RLS); de app valideert alles.
 */
import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { laadEnv } from "./env";

laadEnv();

async function main() {
  const pad = process.argv[2];
  if (!pad) throw new Error("Geef het importbestand op: pnpm taken:importeren bronnen/taken-heiloo.json");
  const inhoud: unknown = JSON.parse(readFileSync(pad, "utf8"));
  const beheerUrl = process.env.DATABASE_URL_BEHEER;
  if (!beheerUrl) throw new Error("DATABASE_URL_BEHEER ontbreekt.");
  const beheerPool = new Pool({ connectionString: beheerUrl, max: 1 });
  const { importeerLijsten } = await import("../src/modules/registraties/taken-service");
  const { pool } = await import("../src/kern/db/client");
  try {
    const res = await drizzle(beheerPool).execute<{ id: string }>(
      sql`select gebruiker_id as id from gebruiker_rol where rol = 'org_beheerder' order by toegekend_op limit 1`,
    );
    const beheerder = res.rows[0]?.id;
    if (!beheerder) throw new Error("Geen beheerder gevonden.");
    const aantal = await importeerLijsten(beheerder, inhoud);
    console.log(`Klaar: ${aantal} lijst(en) toegevoegd.`);
  } finally {
    await beheerPool.end();
    await pool.end();
  }
}

main().catch((fout: unknown) => {
  console.error("Importeren mislukt:", fout instanceof Error ? fout.message : fout);
  process.exitCode = 1;
});
