/**
 * `pnpm online:vullen` — eenmalig: zet handboek, lijsten, formulieren en instellingen van deze computer
 * over naar de lege online database en maakt de eerste beheerder, met een persoonlijke link.
 * Gaat NIET mee: wachtwoorden, sessies, rollen en testinvoer (registraties, ingevulde lijsten).
 * Lokale accounts gaan alleen als naam mee (wie schreef wat) en staan uit. Alles of niets (één transactie).
 * Instellingen in `.env.online` (nooit in Git), zie docs/BEHEER.md.
 */
import { createInterface } from "node:readline/promises";
import { Pool, type PoolClient } from "pg";
import { laadEnv } from "./env";
import { metTls } from "./online.mjs";

/** Volgorde volgt de verwijzingen tussen tabellen. */
const TABELLEN = [
  "gebruiker",
  "vestiging",
  "startscherm_tegel",
  "startscherm_volgorde",
  "handboek_hoofdstuk",
  "handboek_import",
  "handboek_pagina",
  "handboek_versie",
  "handboek_publicatie",
  "handboek_bijlage",
  "handboek_bestand",
  "registratie_formulier",
  "registratie_formulier_versie",
];
const NIET_MEE = ["account", "sessie", "verificatie", "twee_factor", "rate_limit", "inlog_poging", "gebruiker_rol", "logboek", "registratie", "registratie_concept"];

const afdruk = async (c: Pool | PoolClient, tabel: string) =>
  (await c.query<{ n: number; md5: string }>(`select count(*)::int n, coalesce(md5(string_agg(md5(t::text), '' order by md5(t::text))), '') md5 from ${tabel} t`)).rows[0]!;

export async function vulOnline(bron: Pool, doel: Pool): Promise<Record<string, number>> {
  const tabellen = (await bron.query<{ t: string }>("select tablename t from pg_tables where schemaname = 'public'")).rows.map((r) => r.t);
  const onbekend = tabellen.filter((t) => ![...TABELLEN, ...NIET_MEE].includes(t));
  if (onbekend.length) throw new Error(`Nieuwe tabel(len) zonder keuze voor overzetten: ${onbekend.join(", ")}`);

  const c = await doel.connect();
  try {
    await c.query("begin");
    await c.query("set local timezone = 'UTC'");
    if ((await c.query("select 1 from gebruiker limit 1")).rowCount) throw new Error("De online database bevat al gegevens. Er is niets gewijzigd.");
    // De eigenaar valt zelf ook onder de afscherming (FORCE); alleen binnen deze transactie even niet.
    const geforceerd = (
      await c.query<{ t: string }>("select relname t from pg_class where relnamespace = 'public'::regnamespace and relforcerowsecurity")
    ).rows.map((r) => r.t);
    for (const t of geforceerd) await c.query(`alter table ${t} no force row level security`);

    const aantallen: Record<string, number> = {};
    for (const tabel of TABELLEN) {
      const { rows } = await bron.query<{ r: Record<string, unknown> }>(`select to_jsonb(t) r from ${tabel} t`);
      const rijen = rows.map(({ r }) => {
        if (tabel === "gebruiker") return { ...r, two_factor_enabled: false, uitgezet_op: r.uitgezet_op ?? new Date().toISOString() };
        // Pagina en versie verwijzen naar elkaar: verwijzing naar de versie volgt hieronder.
        if (tabel === "handboek_pagina") return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, k.endsWith("versie_id") ? null : v]));
        return r;
      });
      for (let i = 0; i < rijen.length; i += 20) {
        await c.query(`insert into ${tabel} select * from jsonb_populate_recordset(null::${tabel}, $1::jsonb)`, [JSON.stringify(rijen.slice(i, i + 20))]);
      }
      if (tabel === "handboek_versie") {
        const paginas = await bron.query<{ r: Record<string, unknown> }>("select to_jsonb(t) r from handboek_pagina t");
        const kolommen = Object.keys(paginas.rows[0]?.r ?? {}).filter((k) => k.endsWith("versie_id"));
        for (const { r } of paginas.rows) {
          await c.query(`update handboek_pagina set ${kolommen.map((k, i) => `${k} = $${i + 2}`).join(", ")} where id = $1`, [r.id, ...kolommen.map((k) => r[k])]);
        }
      }
      aantallen[tabel] = rijen.length;
    }

    for (const t of geforceerd) await c.query(`alter table ${t} force row level security`);
    // Controle: alles is letterlijk hetzelfde aangekomen (accounts bewust niet: die staan uit).
    const b = await bron.connect();
    try {
      await b.query("set timezone = 'UTC'");
      for (const t of TABELLEN) {
        // Eigenaar leest door de afscherming heen niets; daarom de controle vóór het vastleggen via NO FORCE.
        await c.query(`alter table ${t} no force row level security`);
        const [hier, daar] = [await afdruk(b, t), await afdruk(c, t)];
        if (geforceerd.includes(t)) await c.query(`alter table ${t} force row level security`);
        if (hier.n !== daar.n || (t !== "gebruiker" && hier.md5 !== daar.md5)) throw new Error(`Controle mislukt voor ${t}. Er is niets gewijzigd.`);
      }
    } finally {
      b.release(true);
    }
    await c.query("commit");
    return aantallen;
  } catch (fout) {
    await c.query("rollback").catch(() => {});
    throw fout;
  } finally {
    c.release(true);
  }
}

/** Eerste beheerder rechtstreeks in de database: er is nog niemand die hem via de app kan aanmaken. */
export async function eersteBeheerder(doel: Pool, naam: string, email: string): Promise<string> {
  const { isGeldigeNaam, normaliseerNaam } = await import("../src/kern/auth/naam");
  if (naam.trim().length < 3 || !isGeldigeNaam(naam)) throw new Error("Ongeldige naam.");
  if ((await doel.query("select 1 from gebruiker_rol where rol = 'org_beheerder'")).rowCount) throw new Error("Er is al een beheerder.");
  const { rows } = await doel.query<{ id: string }>(
    `insert into gebruiker (id, name, email, username, email_verified) values (gen_random_uuid(), $1, $2, $3, true)
     on conflict (username) do update set name = excluded.name, email = excluded.email, uitgezet_op = null returning id`,
    [naam.trim(), email.trim().toLowerCase(), normaliseerNaam(naam)],
  );
  await doel.query("insert into gebruiker_rol (gebruiker_id, rol) values ($1, 'org_beheerder')", [rows[0]!.id]);
  return rows[0]!.id;
}

async function main() {
  laadEnv();
  laadEnv(".env.online");
  const { ONLINE_DATABASE_URL, ONLINE_DATABASE_URL_APP, ONLINE_URL, DATABASE_URL_BEHEER, PG_SUPERUSER_WACHTWOORD } = process.env;
  if (!ONLINE_DATABASE_URL || !ONLINE_DATABASE_URL_APP || !ONLINE_URL?.startsWith("https://") || !DATABASE_URL_BEHEER || !PG_SUPERUSER_WACHTWOORD) {
    throw new Error("Vul .env.online in: ONLINE_DATABASE_URL, ONLINE_DATABASE_URL_APP en ONLINE_URL (https://…). Zie docs/BEHEER.md.");
  }
  // Lokaal lezen als superuser: de afscherming verbergt anders rijen.
  const bronUrl = new URL(DATABASE_URL_BEHEER);
  bronUrl.username = "postgres";
  bronUrl.password = PG_SUPERUSER_WACHTWOORD;
  const vraag = createInterface({ input: process.stdin, output: process.stdout });
  const naam = await vraag.question("Voor- en achternaam van de eerste beheerder: ");
  const email = await vraag.question("E-mailadres: ");
  const akkoord = await vraag.question(`Gegevens van deze computer overzetten naar ${ONLINE_URL}? Typ ja: `);
  vraag.close();
  if (akkoord.trim().toLowerCase() !== "ja") return console.log("Gestopt; er is niets gewijzigd.");

  const bron = new Pool({ connectionString: bronUrl.toString(), max: 1 });
  const doel = new Pool({ connectionString: metTls(ONLINE_DATABASE_URL), max: 1 });
  try {
    console.log("Overgezet en gecontroleerd:", await vulOnline(bron, doel));
    const id = await eersteBeheerder(doel, naam, email);
    // De link maakt de app zelf, met de online database en het online adres.
    process.env.DATABASE_URL_APP = metTls(ONLINE_DATABASE_URL_APP);
    process.env.BETTER_AUTH_URL = ONLINE_URL.replace(/\/$/, "");
    const { maakWachtwoordLink } = await import("../src/kern/gebruikers/service");
    const { pool } = await import("../src/kern/db/client");
    console.log(`\nPersoonlijke link voor ${naam} (één keer, 7 dagen geldig):\n${(await maakWachtwoordLink(id, id)).link}`);
    await pool.end();
  } finally {
    await bron.end();
    await doel.end();
  }
}

if (process.argv[1]?.endsWith("online-vullen.ts")) {
  main().catch((fout: unknown) => {
    console.error("Mislukt:", fout instanceof Error ? fout.message : fout);
    process.exitCode = 1;
  });
}
