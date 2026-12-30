/**
 * Draait online na elke nieuwe versie (Procfile: postdeploy), vóórdat bezoekers die versie zien.
 * Voert migraties uit met de eigenaar van de database en controleert dat de app-rol (os_app) niet meer
 * mag dan lokaal. Gaat er iets mis, dan stopt de uitrol en blijft de oude versie draaien.
 * Bewust gewone JavaScript: ontwikkelhulpmiddelen (tsx) zijn online niet geïnstalleerd.
 */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

/** Versleutelde verbinding; Scalingo gebruikt een eigen certificaat. */
export function metTls(url) {
  const u = new URL(url);
  if (u.searchParams.get("sslmode") === "prefer") u.searchParams.set("sslmode", "no-verify");
  return u.toString();
}

function eis(voorwaarde, melding) {
  if (!voorwaarde) throw new Error(melding);
}

export async function brengOpOrde(eigenaarUrl, appUrl) {
  eis(eigenaarUrl, "DATABASE_URL_BEHEER of SCALINGO_POSTGRESQL_URL ontbreekt.");
  eis(appUrl, "DATABASE_URL_APP ontbreekt.");
  eis(new URL(appUrl).username === "os_app", "DATABASE_URL_APP moet de databasegebruiker os_app gebruiken, niet de eigenaar.");

  const eigenaar = new pg.Pool({ connectionString: metTls(eigenaarUrl), max: 1 });
  try {
    const rol = (
      await eigenaar.query("select rolsuper, rolbypassrls, pg_has_role('os_app', current_user, 'member') as lid from pg_roles where rolname = 'os_app'")
    ).rows[0];
    eis(rol, "Databasegebruiker os_app bestaat niet. Maak hem aan bij Scalingo (zie docs/BEHEER.md).");
    eis(!rol.rolsuper && !rol.rolbypassrls && !rol.lid, "Databasegebruiker os_app heeft te veel rechten.");

    await eigenaar.query(`
      alter default privileges in schema public grant select, insert, update, delete on tables to os_app;
      alter default privileges in schema public revoke truncate, references, trigger on tables from os_app;
      grant usage on schema public to os_app;`);
    await migrate(drizzle(eigenaar), { migrationsFolder: "./drizzle" });
    await eigenaar.query(`
      revoke truncate, references, trigger on all tables in schema public from os_app;
      revoke create on schema public from os_app;`);
  } finally {
    await eigenaar.end();
  }

  // Controle met de rol waarmee de app echt draait.
  const app = new pg.Pool({ connectionString: metTls(appUrl), max: 1 });
  try {
    const { rows } = await app.query(`
      select c.relname as tabel, c.relrowsecurity as rls,
             has_table_privilege(c.oid, 'TRUNCATE') as leegmaken,
             has_table_privilege(c.oid, 'UPDATE') as wijzigen,
             pg_has_role(current_user, c.relowner, 'usage') as eigenaar
      from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'`);
    eis(rows.length > 0, "Geen tabellen gevonden.");
    eis(!rows.some((r) => r.eigenaar || r.leegmaken), "os_app is eigenaar van tabellen of mag ze leegmaken.");
    const alleenToevoegen = ["registratie", "registratie_formulier_versie", "handboek_versie", "handboek_publicatie", "handboek_bestand", "logboek"];
    const zonderRls = ["gebruiker", "account", "sessie", "verificatie", "twee_factor", "rate_limit", "inlog_poging"];
    for (const t of alleenToevoegen) eis(rows.some((r) => r.tabel === t && !r.wijzigen), `os_app mag ${t} wijzigen.`);
    const open = rows.filter((r) => !r.rls && !zonderRls.includes(r.tabel)).map((r) => r.tabel);
    eis(open.length === 0, `Zonder afscherming: ${open.join(", ")}`);
    const { aantal } = (await app.query("select count(*)::int as aantal from vestiging")).rows[0];
    eis(aantal === 0, "De vestigingsafscherming werkt niet: os_app ziet vestigingen zonder gebruiker.");
    const maken = (await app.query("select has_schema_privilege('public', 'CREATE') as mag")).rows[0].mag;
    if (maken) console.warn("Let op: os_app mag tabellen aanmaken in deze database. Vraag Scalingo of dat uit kan.");
  } finally {
    await app.end();
  }
  console.log("Database bijgewerkt en rechten gecontroleerd.");
}

if (process.argv[1]?.endsWith("online.mjs")) {
  brengOpOrde(process.env.DATABASE_URL_BEHEER || process.env.SCALINGO_POSTGRESQL_URL, process.env.DATABASE_URL_APP).catch((fout) => {
    console.error("Uitrol gestopt:", fout instanceof Error ? fout.message : "onbekende fout");
    process.exitCode = 1;
  });
}
